import {
  Box,
  Button,
  Card,
  Chip,
  Divider,
  Grid,
  LinearProgress,
  Stack,
  Typography,
  useTheme,
  alpha,
} from '@mui/material'
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded'
import VolumeOffRoundedIcon from '@mui/icons-material/VolumeOffRounded'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import KitchenRoundedIcon from '@mui/icons-material/KitchenRounded'
import TableRestaurantRoundedIcon from '@mui/icons-material/TableRestaurantRounded'
import DeliveryDiningRoundedIcon from '@mui/icons-material/DeliveryDiningRounded'
import ShoppingBagRoundedIcon from '@mui/icons-material/ShoppingBagRounded'
import { useMemo, useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchOrders, updateOrderStatus } from '../data/api.js'

const NEXT_STATE_MAP = {
  PLACED: { next: 'ACCEPTED', label: 'Accept Order', color: 'primary' },
  ACCEPTED: { next: 'PREPARING', label: 'Start Preparing', color: 'warning' },
  PREPARING: { next: 'READY', label: 'Mark as Ready', color: 'info' },
  READY: { next: 'COMPLETED', label: 'Complete Order', color: 'success' },
}

const STATUS_COLORS = {
  PLACED: 'primary',
  ACCEPTED: 'warning',
  PREPARING: 'info',
  READY: 'success',
}

function KitchenPulseCard({ activeOrders, theme }) {
  const now = new Date()
  let avgWaitMins = 0
  if (activeOrders.length > 0) {
    const total = activeOrders.reduce((sum, o) => {
      const created = o.created_at ? new Date(o.created_at) : now
      return sum + Math.max(0, Math.floor((now - created) / 60000))
    }, 0)
    avgWaitMins = (total / activeOrders.length).toFixed(1)
  }

  const overdueCount = activeOrders.filter((o) => {
    const mins = Math.floor((now - new Date(o.created_at || now)) / 60000)
    return mins > 15
  }).length

  let loadLevel = 0
  let loadLabel = 'Quiet'
  let loadColor = theme.palette.success.main
  if (activeOrders.length > 8) {
    loadLevel = 95
    loadLabel = 'Peak Load'
    loadColor = theme.palette.error.main
  } else if (activeOrders.length > 4) {
    loadLevel = 65
    loadLabel = 'Moderate'
    loadColor = theme.palette.warning.main
  } else if (activeOrders.length > 0) {
    loadLevel = 30
    loadLabel = 'Low Load'
    loadColor = theme.palette.success.main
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
          <Typography variant="subtitle1" sx={{ fontWeight: 800, mt: 0.5 }}>
            {loadLabel}
          </Typography>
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
              <Typography component="span" variant="body2" sx={{ fontWeight: 600, ml: 0.5, opacity: 0.7 }}>
                min
              </Typography>
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 2 }}>
            <Box>
              <Typography variant="caption" sx={{ color: alpha('#fff', 0.6), fontWeight: 700, fontSize: 10 }}>
                IN QUEUE
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 900 }}>{activeOrders.length}</Typography>
            </Box>
            {overdueCount > 0 && (
              <Box>
                <Typography variant="caption" sx={{ color: alpha(theme.palette.error.light, 0.9), fontWeight: 700, fontSize: 10 }}>
                  OVERDUE
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 900, color: theme.palette.error.light }}>
                  {overdueCount}
                </Typography>
              </Box>
            )}
          </Box>
        </Stack>
      </Box>
    </Card>
  )
}

function OrderCard({ order, onAction, theme }) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  const createdTime = order.created_at ? new Date(order.created_at) : now
  const elapsedMins = Math.max(0, Math.floor((now - createdTime) / 60000))

  const urgency = elapsedMins > 15 ? 'error' : elapsedMins > 8 ? 'warning' : 'success'
  const urgencyColor = theme.palette[urgency].main

  const formatTime = (mins) => {
    const h = Math.floor(mins / 60).toString().padStart(2, '0')
    const m = (mins % 60).toString().padStart(2, '0')
    return `${h}:${m}`
  }

  const stateConfig = NEXT_STATE_MAP[order.status] || { next: null, label: 'Done' }
  const statusChipColor = STATUS_COLORS[order.status] || 'default'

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
        '&:hover': {
          boxShadow: `0 8px 24px -8px ${alpha(urgencyColor, 0.2)}`,
        },
      }}
    >
      <Box sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Box sx={{ mb: 2 }}>
          {/* Top row: order source badge + timer */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            {/* Table / order type badge */}
            {(() => {
              const tableName = order.table_name || (order.table_number ? `Table ${order.table_number}` : null)
              const isDineIn = !!tableName
              const isDelivery = (order.order_type || '').toLowerCase().includes('deliver')
              const Icon = isDineIn ? TableRestaurantRoundedIcon : isDelivery ? DeliveryDiningRoundedIcon : ShoppingBagRoundedIcon
              const label = tableName || order.order_type || 'Takeaway'
              return (
                <Box
                  sx={{
                    display: 'inline-flex', alignItems: 'center', gap: 0.75,
                    px: 1.25, py: 0.5, borderRadius: 1.5,
                    bgcolor: isDineIn ? alpha(theme.palette.primary.main, 0.1) : alpha(theme.palette.warning.main, 0.1),
                    border: '1px solid',
                    borderColor: isDineIn ? alpha(theme.palette.primary.main, 0.2) : alpha(theme.palette.warning.main, 0.2),
                  }}
                >
                  <Icon sx={{ fontSize: 14, color: isDineIn ? 'primary.main' : 'warning.dark' }} />
                  <Typography sx={{ fontWeight: 800, fontSize: 13, color: isDineIn ? 'primary.main' : 'warning.dark' }}>
                    {label}
                  </Typography>
                </Box>
              )
            })()}

            {/* Timer chip */}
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

          {/* Second row: order id + status chip */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 900, letterSpacing: '-0.01em', lineHeight: 1 }}>
                #{order.id.split('-')[0].toUpperCase()}
              </Typography>
              {order.customer_name && (
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {order.customer_name}
                </Typography>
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

        {/* Progress bar for urgency */}
        <LinearProgress
          variant="determinate"
          value={Math.min(100, (elapsedMins / 20) * 100)}
          sx={{
            height: 3,
            borderRadius: 2,
            mb: 2,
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
                    fontWeight: 900,
                    color: 'primary.main',
                    bgcolor: alpha(theme.palette.primary.main, 0.08),
                    borderRadius: 1,
                    px: 0.75,
                    py: 0.1,
                    fontSize: 13,
                    minWidth: 28,
                    textAlign: 'center',
                  }}
                >
                  {item.quantity}×
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{item.name}</Typography>
              </Box>
              {item.isVeg != null && (
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    bgcolor: item.isVeg ? 'success.main' : 'error.main',
                    flexShrink: 0,
                  }}
                />
              )}
            </Box>
          ))}
          {order.special_instructions && (
            <Box
              sx={{
                borderLeft: `2px solid ${theme.palette.warning.main}`,
                pl: 1.5,
                mt: 1,
              }}
            >
              <Typography variant="caption" sx={{ color: 'warning.dark', fontWeight: 600, fontStyle: 'italic' }}>
                Note: {order.special_instructions}
              </Typography>
            </Box>
          )}
        </Stack>

        {/* Action Button */}
        {stateConfig.next && (
          <Button
            fullWidth
            variant="contained"
            color={stateConfig.color || 'primary'}
            onClick={() => onAction(order.id, stateConfig.next)}
            sx={{
              borderRadius: 2,
              py: 1.1,
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            {stateConfig.label}
          </Button>
        )}
      </Box>
    </Card>
  )
}

export function OnlineOrdersPage() {
  const theme = useTheme()
  const queryClient = useQueryClient()
  const [stationFilter, setStationFilter] = useState('All')
  const [audioEnabled, setAudioEnabled] = useState(false)
  const prevCountRef = useRef(0)

  const { data: allOrders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: fetchOrders,
    refetchInterval: 5000,
  })

  const processMutation = useMutation({
    mutationFn: ({ id, status }) => updateOrderStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })

  const activeOrders = useMemo(() => {
    return allOrders
      .filter((o) => !['COMPLETED', 'CANCELLED'].includes(o.status))
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  }, [allOrders])

  const completedCount = allOrders.filter((o) => o.status === 'COMPLETED').length
  const overdueCount = activeOrders.filter((o) => {
    const mins = Math.floor((new Date() - new Date(o.created_at)) / 60000)
    return mins > 15
  }).length

  useEffect(() => {
    if (activeOrders.length > prevCountRef.current && audioEnabled) {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3')
      audio.play().catch(() => {})
    }
    prevCountRef.current = activeOrders.length
  }, [activeOrders.length, audioEnabled])

  const stations = ['All', 'Main Kitchen', 'Pastry']

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>
            Kitchen Display
          </Typography>
          <Stack direction="row" spacing={2.5} alignItems="center" sx={{ mt: 0.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <CheckCircleRoundedIcon sx={{ fontSize: 15, color: 'success.main' }} />
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {completedCount} Completed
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

        <Stack direction="row" spacing={1} alignItems="center">
          {/* Station filter */}
          <Box
            sx={{
              display: 'flex',
              gap: 0.75,
              bgcolor: alpha(theme.palette.primary.main, 0.05),
              border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
              borderRadius: 3,
              p: 0.5,
            }}
          >
            {stations.map((s) => (
              <Button
                key={s}
                size="small"
                variant={stationFilter === s ? 'contained' : 'text'}
                onClick={() => setStationFilter(s)}
                sx={{ borderRadius: 2, px: 1.5, py: 0.5, fontWeight: 700, fontSize: 12 }}
              >
                {s}
              </Button>
            ))}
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
        </Stack>
      </Box>

      <Divider />

      {/* Content */}
      {isLoading ? (
        <Box sx={{ py: 10, textAlign: 'center' }}>
          <LinearProgress sx={{ maxWidth: 300, mx: 'auto', borderRadius: 2 }} />
          <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary', fontWeight: 600 }}>
            Loading kitchen queue...
          </Typography>
        </Box>
      ) : activeOrders.length === 0 ? (
        <Box
          sx={{
            py: 12,
            textAlign: 'center',
            bgcolor: alpha(theme.palette.success.main, 0.04),
            border: `2px dashed ${alpha(theme.palette.success.main, 0.2)}`,
            borderRadius: 4,
          }}
        >
          <CheckCircleRoundedIcon sx={{ fontSize: 48, color: 'success.main', opacity: 0.5, mb: 1 }} />
          <Typography variant="h5" sx={{ fontWeight: 900, color: 'text.primary', mb: 0.5 }}>
            All caught up!
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            No active orders in the queue right now.
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
            <KitchenPulseCard activeOrders={activeOrders} theme={theme} />
          </Grid>
          {activeOrders.map((order) => (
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
    </Box>
  )
}
