import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  InputAdornment,
  LinearProgress,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
  alpha,
} from '@mui/material'
import AccessTimeRoundedIcon       from '@mui/icons-material/AccessTimeRounded'
import CheckCircleRoundedIcon      from '@mui/icons-material/CheckCircleRounded'
import CancelRoundedIcon           from '@mui/icons-material/CancelRounded'
import VolumeUpRoundedIcon         from '@mui/icons-material/VolumeUpRounded'
import VolumeOffRoundedIcon        from '@mui/icons-material/VolumeOffRounded'
import WarningAmberRoundedIcon     from '@mui/icons-material/WarningAmberRounded'
import KitchenRoundedIcon          from '@mui/icons-material/KitchenRounded'
import TableRestaurantRoundedIcon  from '@mui/icons-material/TableRestaurantRounded'
import DeliveryDiningRoundedIcon   from '@mui/icons-material/DeliveryDiningRounded'
import ShoppingBagRoundedIcon      from '@mui/icons-material/ShoppingBagRounded'
import HistoryRoundedIcon          from '@mui/icons-material/HistoryRounded'
import SearchRoundedIcon           from '@mui/icons-material/SearchRounded'
import ReceiptLongRoundedIcon      from '@mui/icons-material/ReceiptLongRounded'
import TrendingUpRoundedIcon       from '@mui/icons-material/TrendingUpRounded'
import PersonRoundedIcon           from '@mui/icons-material/PersonRounded'
import FlashOnRoundedIcon          from '@mui/icons-material/FlashOnRounded'
import GridViewRoundedIcon         from '@mui/icons-material/GridViewRounded'
import { useMemo, useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchOrders, updateOrderStatus } from '../data/api.js'
import { format, formatDistanceToNow, differenceInMinutes } from 'date-fns'

// ── Helpers ───────────────────────────────────────────────────────────────────

const NEXT_STATE_MAP = {
  PLACED:    { next: 'ACCEPTED',   label: 'Accept Order',    color: 'primary' },
  ACCEPTED:  { next: 'PREPARING',  label: 'Start Preparing', color: 'warning' },
  PREPARING: { next: 'READY',      label: 'Mark as Ready',   color: 'info'    },
  READY:     { next: 'COMPLETED',  label: 'Complete Order',  color: 'success' },
}

const STATUS_COLORS = {
  PLACED:    'primary',
  ACCEPTED:  'warning',
  PREPARING: 'info',
  READY:     'success',
}

// Handle both camelCase (backend aliased) and snake_case (legacy)
function getOrderField(order, camel, snake) {
  return order[camel] ?? order[snake]
}

function orderLabel(order) {
  const tableName   = getOrderField(order, 'tableName',   'table_name')
  const tableNumber = getOrderField(order, 'tableNumber', 'table_number')
  const orderType   = getOrderField(order, 'orderType',   'order_type')
  return tableName || (tableNumber ? `Table ${tableNumber}` : orderType || 'Order')
}

function isDineIn(order) {
  const tableName   = getOrderField(order, 'tableName',   'table_name')
  const tableNumber = getOrderField(order, 'tableNumber', 'table_number')
  return !!(tableName || tableNumber)
}

function getOrderTypeCategory(order) {
  if (isDineIn(order)) return 'dine-in'
  const t = (getOrderField(order, 'orderType', 'order_type') || '').toLowerCase()
  if (t.includes('deliver')) return 'delivery'
  return 'pickup'
}

function getOrderTypeIcon(order) {
  if (isDineIn(order)) return TableRestaurantRoundedIcon
  const t = (getOrderField(order, 'orderType', 'order_type') || '').toLowerCase()
  if (t.includes('deliver')) return DeliveryDiningRoundedIcon
  return ShoppingBagRoundedIcon
}

function applyTypeFilter(orders, typeFilter) {
  if (typeFilter === 'all') return orders
  return orders.filter((o) => getOrderTypeCategory(o) === typeFilter)
}

// ── Filter config ─────────────────────────────────────────────────────────────

const TYPE_FILTERS = [
  { key: 'all',      label: 'All',      Icon: GridViewRoundedIcon,          color: 'primary'  },
  { key: 'dine-in',  label: 'Dine-In',  Icon: TableRestaurantRoundedIcon,   color: 'primary'  },
  { key: 'pickup',   label: 'PickUp',   Icon: ShoppingBagRoundedIcon,       color: 'warning'  },
  { key: 'delivery', label: 'Delivery', Icon: DeliveryDiningRoundedIcon,     color: 'info'     },
]

const HISTORY_STATUS_FILTERS = [
  { key: 'all',       label: 'All',       color: 'primary' },
  { key: 'completed', label: 'Completed', color: 'success' },
  { key: 'cancelled', label: 'Cancelled', color: 'error'   },
]

// ── FilterBar component ───────────────────────────────────────────────────────

function FilterBar({ items, value, onChange, theme }) {
  return (
    <Box
      sx={{
        display: 'flex',
        gap: 0.5,
        bgcolor: 'background.paper',
        border: '1.5px solid',
        borderColor: 'divider',
        borderRadius: 3,
        p: 0.4,
        flexShrink: 0,
      }}
    >
      {items.map(({ key, label, Icon, color }) => {
        const active = value === key
        return (
          <Button
            key={key}
            size="small"
            variant={active ? 'contained' : 'text'}
            color={color || 'primary'}
            disableElevation
            onClick={() => onChange(key)}
            startIcon={Icon ? <Icon sx={{ fontSize: '14px !important' }} /> : undefined}
            sx={{
              borderRadius: 2,
              px: 1.5,
              py: 0.6,
              fontWeight: 800,
              fontSize: 12,
              textTransform: 'none',
              minWidth: 0,
              color: active ? undefined : 'text.secondary',
              transition: 'all 0.15s',
              '&:hover': active
                ? {}
                : {
                    bgcolor: alpha(theme.palette.action.selected, 0.6),
                    color: 'text.primary',
                  },
            }}
          >
            {label}
          </Button>
        )
      })}
    </Box>
  )
}

// ── KitchenPulseCard ──────────────────────────────────────────────────────────

function KitchenPulseCard({ activeOrders, theme }) {
  const now = new Date()
  let avgWaitMins = 0
  if (activeOrders.length > 0) {
    const total = activeOrders.reduce((sum, o) => {
      const created = getOrderField(o, 'createdAt', 'created_at')
      return sum + Math.max(0, Math.floor((now - new Date(created || now)) / 60_000))
    }, 0)
    avgWaitMins = (total / activeOrders.length).toFixed(1)
  }

  const overdueCount = activeOrders.filter((o) => {
    const created = getOrderField(o, 'createdAt', 'created_at')
    const mins = Math.floor((now - new Date(created || now)) / 60_000)
    return mins > 15
  }).length

  let loadLevel = 0
  let loadLabel = 'Quiet'
  let loadColor = theme.palette.success.main
  if (activeOrders.length > 8) {
    loadLevel = 95; loadLabel = 'Peak Load'; loadColor = theme.palette.error.main
  } else if (activeOrders.length > 4) {
    loadLevel = 65; loadLabel = 'Moderate';  loadColor = theme.palette.warning.main
  } else if (activeOrders.length > 0) {
    loadLevel = 30; loadLabel = 'Low Load';  loadColor = theme.palette.success.main
  }

  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        minHeight: 260,
        display: 'flex',
        flexDirection: 'column',
        background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
        color: '#fff',
        borderRadius: 3,
        overflow: 'hidden',
        border: 'none',
      }}
    >
      <Box sx={{ p: 3, flex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <KitchenRoundedIcon sx={{ fontSize: 20 }} />
          <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: '-0.01em' }}>
            Kitchen Pulse
          </Typography>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="caption" sx={{ color: alpha('#fff', 0.6), fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: 10 }}>
            Current Load
          </Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, mt: 0.5 }}>{loadLabel}</Typography>
          <Box sx={{ height: 5, bgcolor: alpha('#fff', 0.15), mt: 1, borderRadius: 3 }}>
            <Box
              sx={{
                height: '100%',
                width: `${loadLevel}%`,
                bgcolor: loadColor,
                borderRadius: 3,
                transition: 'width 0.5s ease',
                boxShadow: `0 0 8px ${alpha(loadColor, 0.6)}`,
              }}
            />
          </Box>
        </Box>

        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" sx={{ color: alpha('#fff', 0.6), fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: 10 }}>
              Avg Wait
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
              {avgWaitMins}
              <Typography component="span" variant="body2" sx={{ fontWeight: 600, ml: 0.5, opacity: 0.7 }}>min</Typography>
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 2 }}>
            <Box>
              <Typography variant="caption" sx={{ color: alpha('#fff', 0.6), fontWeight: 700, fontSize: 10 }}>IN QUEUE</Typography>
              <Typography variant="h6" sx={{ fontWeight: 900 }}>{activeOrders.length}</Typography>
            </Box>
            {overdueCount > 0 && (
              <Box>
                <Typography variant="caption" sx={{ color: alpha(theme.palette.error.light, 0.9), fontWeight: 700, fontSize: 10 }}>OVERDUE</Typography>
                <Typography variant="h6" sx={{ fontWeight: 900, color: theme.palette.error.light }}>{overdueCount}</Typography>
              </Box>
            )}
          </Box>
        </Stack>
      </Box>
    </Card>
  )
}

// ── Active OrderCard ──────────────────────────────────────────────────────────

function OrderCard({ order, onAction, theme }) {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])

  const createdAt   = new Date(getOrderField(order, 'createdAt', 'created_at') || now)
  const elapsedMins = Math.max(0, Math.floor((now - createdAt) / 60_000))
  const urgency     = elapsedMins > 15 ? 'error' : elapsedMins > 8 ? 'warning' : 'success'
  const urgencyColor = theme.palette[urgency].main
  const formatTime   = (m) => `${Math.floor(m / 60).toString().padStart(2, '0')}:${(m % 60).toString().padStart(2, '0')}`

  const stateConfig     = NEXT_STATE_MAP[order.status] || { next: null, label: 'Done' }
  const statusChipColor = STATUS_COLORS[order.status] || 'default'
  const Icon            = getOrderTypeIcon(order)
  const label           = orderLabel(order)
  const dineIn          = isDineIn(order)
  const customerName    = getOrderField(order, 'customerName', 'customer_name')

  const typeColor = dineIn
    ? theme.palette.primary
    : (getOrderField(order, 'orderType', 'order_type') || '').toLowerCase().includes('deliver')
      ? theme.palette.info
      : theme.palette.warning

  return (
    <Card
      elevation={0}
      sx={{
        bgcolor: 'background.paper',
        borderRadius: 3,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        border: '1.5px solid',
        borderColor: 'divider',
        borderLeft: `4px solid ${urgencyColor}`,
        transition: 'box-shadow 0.2s',
        '&:hover': { boxShadow: `0 8px 24px -8px ${alpha(urgencyColor, 0.2)}` },
      }}
    >
      <Box sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Top row */}
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Box
              sx={{
                display: 'inline-flex', alignItems: 'center', gap: 0.75,
                px: 1.25, py: 0.5, borderRadius: 1.5,
                bgcolor: alpha(typeColor.main, 0.1),
                border: '1px solid',
                borderColor: alpha(typeColor.main, 0.2),
              }}
            >
              <Icon sx={{ fontSize: 14, color: typeColor.dark || typeColor.main }} />
              <Typography sx={{ fontWeight: 800, fontSize: 13, color: typeColor.dark || typeColor.main }}>
                {label}
              </Typography>
            </Box>
            <Chip
              icon={<AccessTimeRoundedIcon style={{ fontSize: 12 }} />}
              label={formatTime(elapsedMins)}
              size="small"
              sx={{
                bgcolor: alpha(urgencyColor, 0.1),
                color: urgencyColor,
                fontWeight: 800,
                fontFamily: 'monospace',
                fontSize: 12,
                height: 22,
                '& .MuiChip-icon': { color: urgencyColor },
              }}
            />
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 900, letterSpacing: '-0.01em', lineHeight: 1 }}>
                #{order.orderNumber ?? order.id.split('-')[0].toUpperCase()}
              </Typography>
              {customerName && (
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{customerName}</Typography>
              )}
            </Box>
            <Chip
              label={order.status}
              size="small"
              color={statusChipColor}
              sx={{ fontWeight: 800, height: 22, fontSize: 10 }}
            />
          </Box>
        </Box>

        {/* Progress bar */}
        <LinearProgress
          variant="determinate"
          value={Math.min(100, (elapsedMins / 20) * 100)}
          sx={{
            height: 3, borderRadius: 2, mb: 2,
            bgcolor: alpha(urgencyColor, 0.1),
            '& .MuiLinearProgress-bar': { bgcolor: urgencyColor, borderRadius: 2 },
          }}
        />

        {/* Items */}
        <Stack spacing={1} sx={{ flex: 1, mb: 2.5 }}>
          {(order.items || []).map((item, idx) => (
            <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Typography
                  sx={{
                    fontWeight: 900, color: 'primary.main',
                    bgcolor: alpha(theme.palette.primary.main, 0.08),
                    borderRadius: 1, px: 0.75, py: 0.1,
                    fontSize: 13, minWidth: 28, textAlign: 'center',
                  }}
                >
                  {item.quantity}×
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{item.name}</Typography>
              </Box>
              {item.isVeg != null && (
                <Box
                  sx={{
                    width: 10, height: 10, borderRadius: '50%',
                    bgcolor: item.isVeg ? 'success.main' : 'error.main',
                    flexShrink: 0,
                  }}
                />
              )}
            </Box>
          ))}
          {order.special_instructions && (
            <Box sx={{ borderLeft: `2px solid ${theme.palette.warning.main}`, pl: 1.5, mt: 1 }}>
              <Typography variant="caption" sx={{ color: 'warning.dark', fontWeight: 600, fontStyle: 'italic' }}>
                Note: {order.special_instructions}
              </Typography>
            </Box>
          )}
        </Stack>

        {/* Action button */}
        {stateConfig.next && (
          <Button
            fullWidth
            variant="contained"
            color={stateConfig.color || 'primary'}
            onClick={() => onAction(order.id, stateConfig.next)}
            sx={{ borderRadius: 2, py: 1.1, fontWeight: 800, fontSize: 13 }}
          >
            {stateConfig.label}
          </Button>
        )}
      </Box>
    </Card>
  )
}

// ── History Summary Bar ───────────────────────────────────────────────────────

function HistorySummaryBar({ orders, theme }) {
  const completed = orders.filter((o) => o.status === 'COMPLETED')
  const cancelled  = orders.filter((o) => o.status === 'CANCELLED')

  const totalRevenue = completed.reduce((s, o) => s + Number(o.total ?? o.total_amount ?? 0), 0)

  const timeTakenArr = completed
    .map((o) => {
      const start = new Date(getOrderField(o, 'createdAt',   'created_at')   || 0)
      const end   = new Date(getOrderField(o, 'completedAt', 'completed_at') || 0)
      if (!start || !end || end <= start) return null
      return differenceInMinutes(end, start)
    })
    .filter((v) => v !== null && v > 0 && v < 300)

  const avgMins = timeTakenArr.length
    ? Math.round(timeTakenArr.reduce((s, v) => s + v, 0) / timeTakenArr.length)
    : null

  const tiles = [
    {
      icon: <CheckCircleRoundedIcon fontSize="small" />,
      label: 'Completed',
      value: completed.length,
      color: 'success',
    },
    {
      icon: <TrendingUpRoundedIcon fontSize="small" />,
      label: 'Total Revenue',
      value: `₹${totalRevenue.toLocaleString('en-IN')}`,
      color: 'primary',
    },
    {
      icon: <AccessTimeRoundedIcon fontSize="small" />,
      label: 'Avg. Prep Time',
      value: avgMins != null ? `${avgMins} min` : '—',
      color: 'info',
    },
    {
      icon: <CancelRoundedIcon fontSize="small" />,
      label: 'Cancelled',
      value: cancelled.length,
      color: 'error',
    },
  ]

  return (
    <Grid container spacing={2} sx={{ mb: 3 }}>
      {tiles.map((t) => {
        const palette = theme.palette[t.color]
        return (
          <Grid key={t.label} size={{ xs: 6, sm: 3 }}>
            <Box
              sx={{
                p: 2,
                borderRadius: 3,
                bgcolor: alpha(palette.main, 0.06),
                border: `1.5px solid ${alpha(palette.main, 0.15)}`,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <Box
                sx={{
                  p: 1,
                  borderRadius: 2,
                  bgcolor: alpha(palette.main, 0.12),
                  color: palette.main,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {t.icon}
              </Box>
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', lineHeight: 1.2 }}>
                  {t.label}
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 900, color: palette.dark || palette.main, lineHeight: 1.2 }}>
                  {t.value}
                </Typography>
              </Box>
            </Box>
          </Grid>
        )
      })}
    </Grid>
  )
}

// ── HistoryOrderCard ──────────────────────────────────────────────────────────

function HistoryOrderCard({ order, theme }) {
  const createdAt    = new Date(getOrderField(order, 'createdAt',   'created_at')   || Date.now())
  const completedAtRaw = getOrderField(order, 'completedAt', 'completed_at')
  const completedAt  = completedAtRaw ? new Date(completedAtRaw) : null
  const customerName = getOrderField(order, 'customerName', 'customer_name')
  const paymentMethod = getOrderField(order, 'paymentMethod', 'payment_method')
  const total         = Number(order.total ?? order.total_amount ?? 0)
  const isCancelled   = order.status === 'CANCELLED'

  const timeTakenMins = completedAt && completedAt > createdAt
    ? differenceInMinutes(completedAt, createdAt)
    : null

  const accentColor  = isCancelled ? theme.palette.error.main : theme.palette.success.main
  const Icon         = getOrderTypeIcon(order)
  const label        = orderLabel(order)
  const dineIn       = isDineIn(order)
  const typeCategory = getOrderTypeCategory(order)

  const typeColorMap = {
    'dine-in':  { main: theme.palette.primary.main,  dark: theme.palette.primary.dark  },
    'pickup':   { main: theme.palette.warning.main,  dark: theme.palette.warning.dark  },
    'delivery': { main: theme.palette.info.main,     dark: theme.palette.info.dark     },
  }
  const typeColor = typeColorMap[typeCategory] || typeColorMap['dine-in']

  let relTime = ''
  try { relTime = formatDistanceToNow(createdAt, { addSuffix: true }) } catch {}

  let formattedTime = ''
  try { formattedTime = format(createdAt, 'dd MMM, hh:mm a') } catch {}

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 3,
        border: '1.5px solid',
        borderColor: 'divider',
        borderLeft: `4px solid ${accentColor}`,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        opacity: isCancelled ? 0.78 : 1,
        transition: 'box-shadow 0.2s, transform 0.2s',
        '&:hover': {
          boxShadow: `0 6px 20px -6px ${alpha(accentColor, 0.25)}`,
          transform: 'translateY(-1px)',
        },
      }}
    >
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 }, flex: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>

        {/* Row 1: ID + status */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 900, letterSpacing: '-0.01em', lineHeight: 1.1 }}>
              #{order.orderNumber ?? order.id.split('-')[0].toUpperCase()}
            </Typography>
            <Tooltip title={formattedTime}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, cursor: 'default' }}>
                {relTime}
              </Typography>
            </Tooltip>
          </Box>
          <Chip
            label={isCancelled ? 'Cancelled' : 'Completed'}
            size="small"
            color={isCancelled ? 'error' : 'success'}
            variant={isCancelled ? 'outlined' : 'filled'}
            sx={{ fontWeight: 800, height: 22, fontSize: 10 }}
          />
        </Box>

        {/* Row 2: order type + customer */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Box
            sx={{
              display: 'inline-flex', alignItems: 'center', gap: 0.6,
              px: 1, py: 0.35, borderRadius: 1.5,
              bgcolor: alpha(typeColor.main, 0.1),
              border: `1px solid ${alpha(typeColor.main, 0.2)}`,
            }}
          >
            <Icon sx={{ fontSize: 13, color: typeColor.dark || typeColor.main }} />
            <Typography sx={{ fontWeight: 800, fontSize: 12, color: typeColor.dark || typeColor.main }}>
              {label}
            </Typography>
          </Box>
          {customerName && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
              <PersonRoundedIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                {customerName}
              </Typography>
            </Box>
          )}
        </Box>

        {/* Items list */}
        <Box sx={{ flex: 1 }}>
          {(order.items || []).slice(0, 4).map((item, i) => (
            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.4 }}>
              <Typography
                sx={{
                  fontWeight: 900, fontSize: 11,
                  color: 'primary.main',
                  bgcolor: alpha(theme.palette.primary.main, 0.08),
                  borderRadius: 0.75, px: 0.5, minWidth: 22, textAlign: 'center',
                }}
              >
                {item.quantity}×
              </Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary' }}>
                {item.name}
              </Typography>
            </Box>
          ))}
          {(order.items || []).length > 4 && (
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, pl: 0.25 }}>
              +{(order.items || []).length - 4} more items
            </Typography>
          )}
          {!(order.items?.length) && (
            <Typography variant="caption" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
              No item details
            </Typography>
          )}
        </Box>

        <Divider sx={{ borderStyle: 'dashed' }} />

        {/* Footer: time taken + payment + total */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.5, flexWrap: 'wrap' }}>
          <Stack direction="row" spacing={0.75} flexWrap="wrap">
            {timeTakenMins != null && (
              <Chip
                icon={<AccessTimeRoundedIcon sx={{ fontSize: '11px !important' }} />}
                label={`${timeTakenMins} min`}
                size="small"
                variant="outlined"
                sx={{ height: 20, fontSize: 10, fontWeight: 800, '& .MuiChip-label': { px: 0.75 } }}
              />
            )}
            {paymentMethod && !isCancelled && (
              <Chip
                icon={<FlashOnRoundedIcon sx={{ fontSize: '11px !important' }} />}
                label={paymentMethod}
                size="small"
                variant="outlined"
                color="primary"
                sx={{ height: 20, fontSize: 10, fontWeight: 800, '& .MuiChip-label': { px: 0.75 } }}
              />
            )}
          </Stack>
          {!isCancelled && total > 0 && (
            <Typography sx={{ fontWeight: 900, fontSize: 14, color: 'success.dark', letterSpacing: '-0.02em' }}>
              ₹{total.toLocaleString('en-IN')}
            </Typography>
          )}
        </Box>

      </CardContent>
    </Card>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export function OnlineOrdersPage() {
  const theme       = useTheme()
  const queryClient = useQueryClient()

  const [activeTab,         setActiveTab]         = useState('queue')
  const [queueTypeFilter,   setQueueTypeFilter]   = useState('all')
  const [audioEnabled,      setAudioEnabled]      = useState(false)
  const [historyStatusFilter, setHistoryStatusFilter] = useState('all')
  const [historyTypeFilter,   setHistoryTypeFilter]   = useState('all')
  const [historySearch,     setHistorySearch]     = useState('')

  const prevCountRef = useRef(0)
  const alertAudioRef = useRef(null)
  useEffect(() => {
    alertAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3')
  }, [])

  const { data: allOrders = [], isLoading } = useQuery({
    queryKey:        ['orders'],
    queryFn:         fetchOrders,
    refetchInterval: 8_000,
  })

  const processMutation = useMutation({
    mutationFn: ({ id, status }) => updateOrderStatus(id, status),
    onSuccess:  () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })

  const activeOrders = useMemo(
    () =>
      allOrders
        .filter((o) => !['COMPLETED', 'CANCELLED'].includes(o.status))
        .sort((a, b) => new Date(getOrderField(a, 'createdAt', 'created_at')) - new Date(getOrderField(b, 'createdAt', 'created_at'))),
    [allOrders],
  )

  const filteredActiveOrders = useMemo(
    () => applyTypeFilter(activeOrders, queueTypeFilter),
    [activeOrders, queueTypeFilter],
  )

  const historyOrders = useMemo(() => {
    let list = allOrders.filter((o) => ['COMPLETED', 'CANCELLED'].includes(o.status))

    if (historyStatusFilter === 'completed') list = list.filter((o) => o.status === 'COMPLETED')
    if (historyStatusFilter === 'cancelled') list = list.filter((o) => o.status === 'CANCELLED')

    list = applyTypeFilter(list, historyTypeFilter)

    if (historySearch.trim()) {
      const q = historySearch.trim().toLowerCase()
      list = list.filter((o) => {
        const id   = (o.id || '').toLowerCase()
        const name = (getOrderField(o, 'customerName', 'customer_name') || '').toLowerCase()
        const tbl  = orderLabel(o).toLowerCase()
        return id.includes(q) || name.includes(q) || tbl.includes(q)
      })
    }

    return list.sort(
      (a, b) =>
        new Date(getOrderField(b, 'createdAt', 'created_at')) -
        new Date(getOrderField(a, 'createdAt', 'created_at')),
    )
  }, [allOrders, historyStatusFilter, historyTypeFilter, historySearch])

  const overdueCount = activeOrders.filter((o) => {
    const created = getOrderField(o, 'createdAt', 'created_at')
    const mins = Math.floor((new Date() - new Date(created)) / 60_000)
    return mins > 15
  }).length

  useEffect(() => {
    if (activeOrders.length > prevCountRef.current && audioEnabled && alertAudioRef.current) {
      alertAudioRef.current.currentTime = 0
      alertAudioRef.current.play().catch(() => {})
    }
    prevCountRef.current = activeOrders.length
  }, [activeOrders.length, audioEnabled])

  // Count per type for filter badge labels
  const queueTypeCounts = useMemo(() => {
    const counts = { all: activeOrders.length }
    activeOrders.forEach((o) => {
      const t = getOrderTypeCategory(o)
      counts[t] = (counts[t] || 0) + 1
    })
    return counts
  }, [activeOrders])

  const historyTypeCounts = useMemo(() => {
    const base = allOrders.filter((o) => ['COMPLETED', 'CANCELLED'].includes(o.status))
    const counts = { all: base.length }
    base.forEach((o) => {
      const t = getOrderTypeCategory(o)
      counts[t] = (counts[t] || 0) + 1
    })
    return counts
  }, [allOrders])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>
            Kitchen Display & Order Queue
          </Typography>
          <Stack direction="row" spacing={2.5} alignItems="center" sx={{ mt: 0.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <CheckCircleRoundedIcon sx={{ fontSize: 15, color: 'success.main' }} />
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {allOrders.filter((o) => o.status === 'COMPLETED').length} Completed
              </Typography>
            </Box>
            {overdueCount > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <WarningAmberRoundedIcon sx={{ fontSize: 15, color: 'error.main' }} />
                <Typography variant="body2" sx={{ color: 'error.main', fontWeight: 700 }}>
                  {overdueCount} Overdue
                </Typography>
              </Box>
            )}
          </Stack>
        </Box>

        {/* Audio toggle */}
        <Button
          size="small"
          variant="outlined"
          startIcon={audioEnabled ? <VolumeUpRoundedIcon /> : <VolumeOffRoundedIcon />}
          onClick={() => setAudioEnabled((v) => !v)}
          color={audioEnabled ? 'success' : 'inherit'}
          sx={{ borderRadius: 2.5, fontWeight: 700, px: 2 }}
        >
          {audioEnabled ? 'Sound On' : 'Sound Off'}
        </Button>
      </Box>

      {/* ── Tab switcher ────────────────────────────────────────────────────── */}
      <Box
        sx={{
          display: 'flex',
          gap: 0.5,
          bgcolor: 'background.paper',
          border: '1.5px solid',
          borderColor: 'divider',
          borderRadius: 3,
          p: 0.4,
          width: 'fit-content',
        }}
      >
        {[
          { key: 'queue',   label: 'Active Queue',  count: activeOrders.length,  icon: <KitchenRoundedIcon sx={{ fontSize: 16 }} /> },
          { key: 'history', label: 'Order History', count: historyOrders.length, icon: <HistoryRoundedIcon sx={{ fontSize: 16 }} /> },
        ].map(({ key, label, count, icon }) => {
          const isActive = activeTab === key
          return (
            <Button
              key={key}
              size="small"
              variant={isActive ? 'contained' : 'text'}
              disableElevation
              startIcon={icon}
              onClick={() => setActiveTab(key)}
              sx={{
                borderRadius: 2.5,
                px: 2,
                py: 0.9,
                fontWeight: 800,
                fontSize: 13,
                textTransform: 'none',
                color: isActive ? undefined : 'text.secondary',
                gap: 0.75,
              }}
            >
              {label}
              <Chip
                label={count}
                size="small"
                sx={{
                  height: 18,
                  fontSize: 10,
                  fontWeight: 900,
                  ml: 0.25,
                  bgcolor: isActive ? 'rgba(255,255,255,0.25)' : alpha(theme.palette.primary.main, 0.1),
                  color: isActive ? '#fff' : 'primary.main',
                  '& .MuiChip-label': { px: 0.75 },
                }}
              />
            </Button>
          )
        })}
      </Box>

      <Divider />

      {/* ══════════════════════════════════════════════════════════════════════
          ACTIVE QUEUE TAB
      ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'queue' && (
        <>
          {/* Order type filter for queue */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: 10 }}>
              Filter by type
            </Typography>
            <FilterBar
              items={TYPE_FILTERS.map((f) => ({
                ...f,
                label: `${f.label}${queueTypeCounts[f.key] != null ? ` (${queueTypeCounts[f.key]})` : ''}`,
              }))}
              value={queueTypeFilter}
              onChange={setQueueTypeFilter}
              theme={theme}
            />
            {queueTypeFilter !== 'all' && (
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                {filteredActiveOrders.length} order{filteredActiveOrders.length !== 1 ? 's' : ''}
              </Typography>
            )}
          </Box>

          {isLoading ? (
            <Box sx={{ py: 10, textAlign: 'center' }}>
              <LinearProgress sx={{ maxWidth: 300, mx: 'auto', borderRadius: 2 }} />
              <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary', fontWeight: 600 }}>
                Loading kitchen queue...
              </Typography>
            </Box>
          ) : filteredActiveOrders.length === 0 ? (
            <Box
              sx={{
                py: 12, textAlign: 'center',
                bgcolor: alpha(theme.palette.success.main, 0.04),
                border: `2px dashed ${alpha(theme.palette.success.main, 0.2)}`,
                borderRadius: 4,
              }}
            >
              <CheckCircleRoundedIcon sx={{ fontSize: 48, color: 'success.main', opacity: 0.5, mb: 1 }} />
              <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.5 }}>
                {queueTypeFilter === 'all' ? 'All caught up!' : `No ${queueTypeFilter} orders`}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {queueTypeFilter === 'all'
                  ? 'No active orders in the queue right now.'
                  : 'No active orders match this filter.'}
              </Typography>
              <Button
                variant="outlined"
                size="small"
                startIcon={<HistoryRoundedIcon />}
                onClick={() => setActiveTab('history')}
                sx={{ mt: 2, borderRadius: 2.5, fontWeight: 700, textTransform: 'none' }}
              >
                View Order History
              </Button>
            </Box>
          ) : (
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                <KitchenPulseCard activeOrders={filteredActiveOrders} theme={theme} />
              </Grid>
              {filteredActiveOrders.map((order) => (
                <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={order.id}>
                  <OrderCard
                    order={order}
                    theme={theme}
                    onAction={(id, status) => processMutation.mutate({ id, status })}
                  />
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          HISTORY TAB
      ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'history' && (
        <>
          {/* Summary stats */}
          <HistorySummaryBar
            orders={allOrders.filter((o) => ['COMPLETED', 'CANCELLED'].includes(o.status))}
            theme={theme}
          />

          {/* Filters + search */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, mb: 0.5 }}>

            {/* Row 1: Status + Type filters */}
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Status filter */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: 10, whiteSpace: 'nowrap' }}>
                  Status
                </Typography>
                <FilterBar
                  items={HISTORY_STATUS_FILTERS}
                  value={historyStatusFilter}
                  onChange={setHistoryStatusFilter}
                  theme={theme}
                />
              </Box>

              <Box sx={{ width: '1px', height: 28, bgcolor: 'divider', flexShrink: 0, display: { xs: 'none', sm: 'block' } }} />

              {/* Type filter */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: 10, whiteSpace: 'nowrap' }}>
                  Type
                </Typography>
                <FilterBar
                  items={TYPE_FILTERS.map((f) => ({
                    ...f,
                    label: `${f.label}${historyTypeCounts[f.key] != null ? ` (${historyTypeCounts[f.key]})` : ''}`,
                  }))}
                  value={historyTypeFilter}
                  onChange={setHistoryTypeFilter}
                  theme={theme}
                />
              </Box>
            </Box>

            {/* Row 2: Search + count */}
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
              <TextField
                size="small"
                placeholder="Search by order ID, customer, table..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                sx={{ flex: 1, minWidth: 220, maxWidth: 420 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                  sx: { borderRadius: 3, fontSize: 13 },
                }}
              />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, whiteSpace: 'nowrap' }}>
                {historyOrders.length} order{historyOrders.length !== 1 ? 's' : ''}
              </Typography>
            </Box>
          </Box>

          {/* History grid */}
          {isLoading ? (
            <Box sx={{ py: 6, textAlign: 'center' }}>
              <LinearProgress sx={{ maxWidth: 300, mx: 'auto', borderRadius: 2 }} />
            </Box>
          ) : historyOrders.length === 0 ? (
            <Box
              sx={{
                py: 10, textAlign: 'center',
                bgcolor: alpha(theme.palette.action.selected, 0.3),
                border: `2px dashed ${alpha(theme.palette.action.disabled, 0.3)}`,
                borderRadius: 4,
              }}
            >
              <ReceiptLongRoundedIcon sx={{ fontSize: 44, color: 'text.disabled', mb: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.secondary' }}>
                No history found
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.disabled', fontWeight: 600 }}>
                {historySearch ? 'Try a different search term' : 'Completed orders will appear here'}
              </Typography>
            </Box>
          ) : (
            <Grid container spacing={2}>
              {historyOrders.map((order) => (
                <Grid key={order.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                  <HistoryOrderCard order={order} theme={theme} />
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}
    </Box>
  )
}
