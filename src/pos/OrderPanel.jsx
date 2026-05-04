import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
  useTheme,
  alpha,
} from '@mui/material'
import RemoveRoundedIcon          from '@mui/icons-material/RemoveRounded'
import AddRoundedIcon             from '@mui/icons-material/AddRounded'
import ShoppingCartRoundedIcon    from '@mui/icons-material/ShoppingCartRounded'
import ReceiptRoundedIcon         from '@mui/icons-material/ReceiptRounded'
import DoneRoundedIcon            from '@mui/icons-material/DoneRounded'
import SendRoundedIcon            from '@mui/icons-material/SendRounded'
import PersonRoundedIcon          from '@mui/icons-material/PersonRounded'
import PhoneRoundedIcon           from '@mui/icons-material/PhoneRounded'
import TableRestaurantRoundedIcon from '@mui/icons-material/TableRestaurantRounded'
import KitchenRoundedIcon         from '@mui/icons-material/KitchenRounded'
import CheckCircleRoundedIcon     from '@mui/icons-material/CheckCircleRounded'
import HourglassTopRoundedIcon    from '@mui/icons-material/HourglassTopRounded'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import RestaurantRoundedIcon      from '@mui/icons-material/RestaurantRounded'
import CelebrationRoundedIcon     from '@mui/icons-material/CelebrationRounded'
import PaymentsRoundedIcon        from '@mui/icons-material/PaymentsRounded'
import AddShoppingCartRoundedIcon from '@mui/icons-material/AddShoppingCartRounded'
import LockRoundedIcon           from '@mui/icons-material/LockRounded'
import { useMemo, useState, useEffect, useRef } from 'react'
import { usePosStore }     from '../state/posStore.js'
import { fetchOrderStatus } from '../data/api.js'

const GST_RATE = 0.05

function calcSubtotal(lines) {
  return lines.reduce((s, l) => s + l.price * l.qty, 0)
}

function calcItemCount(lines) {
  return lines.reduce((s, l) => s + l.qty, 0)
}

// ─── Kitchen status banner ────────────────────────────────────────────────────

const STATUS_CFG = {
  PLACED: {
    label: 'Waiting for kitchen to accept...',
    icon: HourglassTopRoundedIcon,
    tone: 'info',
  },
  ACCEPTED: {
    label: 'Kitchen accepted your order',
    icon: CheckCircleRoundedIcon,
    tone: 'success',
  },
  CONFIRMED: {
    label: 'Order confirmed by kitchen',
    icon: CheckCircleRoundedIcon,
    tone: 'success',
  },
  PREPARING: {
    label: 'Kitchen is preparing your order...',
    icon: LocalFireDepartmentRoundedIcon,
    tone: 'warning',
  },
  READY: {
    label: 'Food is ready! Serve the customer 🍽️',
    icon: RestaurantRoundedIcon,
    tone: 'success',
  },
}

function KitchenStatusBanner({ status }) {
  const theme = useTheme()
  const cfg = STATUS_CFG[status]
  if (!cfg) return null

  const palette = theme.palette[cfg.tone]
  const Icon = cfg.icon
  const isReady = status === 'READY'

  return (
    <Box
      sx={{
        mx: 1.5,
        mb: 0.5,
        mt: 0.75,
        px: 1.5,
        py: 0.9,
        borderRadius: 2.5,
        bgcolor: alpha(palette.main, 0.08),
        border: `1.5px solid ${alpha(palette.main, isReady ? 0.4 : 0.2)}`,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        ...(isReady && {
          animation: 'kdsPulse 1.8s ease-in-out infinite',
          '@keyframes kdsPulse': {
            '0%,100%': { boxShadow: `0 0 0 0 ${alpha(palette.main, 0.25)}` },
            '50%':     { boxShadow: `0 0 0 6px ${alpha(palette.main, 0)}` },
          },
        }),
      }}
    >
      <Icon sx={{ fontSize: 15, color: palette.dark || palette.main, flexShrink: 0 }} />
      <Typography
        sx={{
          fontWeight: 800,
          fontSize: 12,
          color: palette.dark || palette.main,
          flex: 1,
          lineHeight: 1.3,
        }}
      >
        {cfg.label}
      </Typography>
      {isReady && (
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: palette.main,
            flexShrink: 0,
            animation: 'dot 1s ease-in-out infinite',
            '@keyframes dot': {
              '0%,100%': { opacity: 1 },
              '50%':     { opacity: 0.3 },
            },
          }}
        />
      )}
    </Box>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function OrderPanel() {
  const theme = useTheme()

  const activeTableId          = usePosStore((s) => s.ui.activeTableId)
  const tables                 = usePosStore((s) => s.tables)
  const orders                 = usePosStore((s) => s.orders)
  const walkInOrders           = usePosStore((s) => s.walkInOrders)
  const setLineQty             = usePosStore((s) => s.actions.setLineQty)
  const ensureRunningOrder     = usePosStore((s) => s.actions.ensureRunningOrder)
  const ensureWalkInOrder      = usePosStore((s) => s.actions.ensureWalkInOrder)
  const sendKot                = usePosStore((s) => s.actions.sendKot)
  const settleOrder            = usePosStore((s) => s.actions.settleOrder)
  const setOrderBackendStatus  = usePosStore((s) => s.actions.setOrderBackendStatus)
  const setPosView             = usePosStore((s) => s.actions.setPosView)
  const orderMode              = usePosStore((s) => s.ui.orderMode)

  // For Dine-In, resolve via the active table. For other modes, use the walk-in order slot.
  const table = useMemo(
    () => orderMode === 'Dine-In' ? tables.find((t) => t.id === activeTableId) : null,
    [tables, activeTableId, orderMode],
  )
  const order = useMemo(() => {
    if (orderMode === 'Dine-In') {
      const id = table?.activeOrderId
      if (!id) return null
      return orders.find((o) => o.id === id) ?? null
    }
    const id = walkInOrders?.[orderMode]
    if (!id) return null
    return orders.find((o) => o.id === id && o.status === 'running') ?? null
  }, [orders, table, orderMode, walkInOrders])

  const [paymentMode,      setPaymentMode]      = useState('Cash')
  const [trackedOrderId,   setTrackedOrderId]   = useState(order?.id)
  const [customerName,     setCustomerName]     = useState(order?.customer?.name  || '')
  const [customerPhone,    setCustomerPhone]    = useState(order?.customer?.phone || '')
  const [kdsOpen,          setKdsOpen]          = useState(false)
  const [settleOpen,       setSettleOpen]       = useState(false)
  const [isPrepaid,        setIsPrepaid]        = useState(false)
  const [settleSnack,      setSettleSnack]      = useState(false)
  const [settledTotal,     setSettledTotal]     = useState(0)
  const [settledMode,      setSettledMode]      = useState('Cash')

  // Reset local fields when order changes
  if (order?.id !== trackedOrderId) {
    setTrackedOrderId(order?.id)
    setCustomerName(order?.customer?.name  || '')
    setCustomerPhone(order?.customer?.phone || '')
    setIsPrepaid(false)
  }

  // ── Unsent-item tracking ──────────────────────────────────────────────────
  const sentLineQtys  = useMemo(() => order?.sentLineQtys ?? {}, [order])
  const backendStatus = order?.backendStatus ?? null
  const kdsSent       = !!order?.kdsSentAt

  const unsentLines = useMemo(() => {
    if (!order) return []
    return order.lines
      .map((l) => ({ ...l, qty: l.qty - (sentLineQtys[l.id] ?? 0) }))
      .filter((l) => l.qty > 0)
  }, [order, sentLineQtys])

  const hasUnsentItems = unsentLines.length > 0

  // ── Backend-status polling ────────────────────────────────────────────────
  const pollRef = useRef(null)
  useEffect(() => {
    if (pollRef.current) clearInterval(pollRef.current)
    if (!order?.id || !order?.kdsSentAt) return
    if (['COMPLETED', 'CANCELLED', 'DELIVERED'].includes(backendStatus)) return

    let active = true
    const poll = async () => {
      try {
        const data = await fetchOrderStatus(order.id)
        if (!active) return
        const s = data?.data?.status
        if (s && s !== backendStatus) setOrderBackendStatus(order.id, s)
      } catch { /* network error – try again next interval */ }
    }

    poll()
    pollRef.current = setInterval(poll, 10_000)
    return () => {
      active = false
      clearInterval(pollRef.current)
    }
  }, [order?.id, order?.kdsSentAt, backendStatus])   // eslint-disable-line react-hooks/exhaustive-deps

  // ── Derived values ────────────────────────────────────────────────────────
  const subtotal  = useMemo(() => calcSubtotal(order?.lines ?? []), [order])
  const gst       = Math.round(subtotal * GST_RATE)
  const total     = subtotal + gst
  const itemCount = useMemo(() => calcItemCount(order?.lines ?? []), [order])
  const hasItems  = !!(order && order.lines.length > 0)

  // Dine-In: once a KOT has been sent, block settling until kitchen marks READY or COMPLETED.
  // READY/COMPLETED means kitchen confirmed — allow normal settle.
  // PLACED/ACCEPTED/PREPARING — kitchen still working; show "Pay Upfront" (prepaid gate).
  const settleBlocked = orderMode === 'Dine-In' && kdsSent && !['READY', 'COMPLETED'].includes(backendStatus)
  const canSettle     = hasItems

  // ── KDS button configuration ──────────────────────────────────────────────
  const kdsCfg = useMemo(() => {
    if (!kdsSent || hasUnsentItems) {
      return {
        label:    kdsSent ? 'Send Add-on KOT' : 'Send KDS',
        Icon:     kdsSent ? AddShoppingCartRoundedIcon : SendRoundedIcon,
        disabled: !hasItems,
        variant:  'outlined',
        color:    'primary',
        sx:       {},
      }
    }
    if (backendStatus === 'READY') {
      return {
        label:    'Food is Ready!',
        Icon:     RestaurantRoundedIcon,
        disabled: true,
        variant:  'outlined',
        color:    'success',
        sx:       {
          bgcolor: alpha(theme.palette.success.main, 0.06),
          borderColor: alpha(theme.palette.success.main, 0.35),
          color: 'success.dark',
        },
      }
    }
    if (backendStatus === 'PREPARING') {
      return {
        label:    'Kitchen Preparing...',
        Icon:     LocalFireDepartmentRoundedIcon,
        disabled: true,
        variant:  'outlined',
        color:    'warning',
        sx:       {
          bgcolor: alpha(theme.palette.warning.main, 0.06),
          borderColor: alpha(theme.palette.warning.main, 0.35),
          color: 'warning.dark',
        },
      }
    }
    // Default sent state
    return {
      label:    'Sent to Kitchen ✓',
      Icon:     CheckCircleRoundedIcon,
      disabled: true,
      variant:  'outlined',
      color:    'success',
      sx:       {
        bgcolor: alpha(theme.palette.success.main, 0.05),
        borderColor: alpha(theme.palette.success.main, 0.25),
        color: 'success.dark',
      },
    }
  }, [kdsSent, hasUnsentItems, hasItems, backendStatus, theme])

  // ── Settle handler ────────────────────────────────────────────────────────
  const handleConfirmSettle = () => {
    const snapTotal = total
    const snapMode  = paymentMode
    // Prepaid: auto-send KOT to kitchen before settling if not already sent
    if (orderMode === 'Dine-In' && isPrepaid && !kdsSent) {
      sendKot(order.id)
    }
    settleOrder(order.id, paymentMode, {
      name:  customerName.trim(),
      phone: customerPhone.trim(),
    })
    setSettleOpen(false)
    setIsPrepaid(false)
    setSettledTotal(snapTotal)
    setSettledMode(snapMode)
    setSettleSnack(true)
    setTimeout(() => setPosView('tables'), 800)
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* ── Order header ──────────────────────────────────────────────────── */}
      <Box sx={{ px: 2.5, py: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 38, height: 38, borderRadius: 2,
            bgcolor: alpha(theme.palette.primary.main, 0.1),
            color: 'primary.main',
            display: 'grid', placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <ShoppingCartRoundedIcon fontSize="small" />
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.2 }}>
            {orderMode === 'Dine-In'
              ? table?.name || 'Select Table'
              : `${orderMode} Order`}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {itemCount > 0
              ? `${itemCount} item${itemCount !== 1 ? 's' : ''} in cart`
              : 'Cart is empty'}
          </Typography>
        </Box>

        {order?.status === 'running' ? (
          <Chip
            size="small"
            label="Running"
            color="success"
            sx={{ fontWeight: 800, height: 22, fontSize: 11 }}
          />
        ) : (
          <Button
            size="small"
            variant="contained"
            disabled={orderMode === 'Dine-In' && !table}
            onClick={() => {
              if (orderMode === 'Dine-In') ensureRunningOrder(activeTableId || 'walk_in')
              else ensureWalkInOrder(orderMode)
            }}
            sx={{ borderRadius: 2, px: 2, fontWeight: 800, fontSize: 12 }}
          >
            Start
          </Button>
        )}
      </Box>

      <Divider />

      {/* ── Kitchen status banner ─────────────────────────────────────────── */}
      {kdsSent && backendStatus && (
        <KitchenStatusBanner status={backendStatus} />
      )}

      {/* ── Cart items ────────────────────────────────────────────────────── */}
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          p: 1.5,
          bgcolor: alpha(theme.palette.background.default, 0.6),
        }}
      >
        {!hasItems ? (
          <Box
            sx={{
              height: '100%',
              minHeight: 160,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'text.secondary',
              opacity: 0.5,
              gap: 1,
            }}
          >
            <Box sx={{ p: 2, borderRadius: '50%', bgcolor: 'divider' }}>
              <ReceiptRoundedIcon sx={{ fontSize: 28 }} />
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>Your plate is empty</Typography>
            <Typography variant="caption" sx={{ textAlign: 'center', px: 2 }}>
              Select a table and add items from the menu
            </Typography>
          </Box>
        ) : (
          <Stack spacing={1}>
            {order.lines.map((l) => {
              const sentQty   = sentLineQtys[l.id] ?? 0
              const unsentQty = l.qty - sentQty
              const isSent    = sentQty > 0

              return (
                <Box
                  key={l.id}
                  sx={{
                    p: 1.25,
                    borderRadius: 2.5,
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: isSent
                      ? alpha(theme.palette.success.main, 0.22)
                      : 'divider',
                    transition: 'border-color 0.2s',
                    '&:hover': {
                      borderColor: isSent ? 'success.main' : 'primary.main',
                    },
                    position: 'relative',
                  }}
                >
                  {/* Sent indicator */}
                  {isSent && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 8, right: 8,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5,
                      }}
                    >
                      <KitchenRoundedIcon
                        sx={{ fontSize: 12, color: 'success.main', opacity: 0.7 }}
                      />
                      {unsentQty > 0 && (
                        <Chip
                          label={`+${unsentQty}`}
                          size="small"
                          color="warning"
                          sx={{
                            height: 16,
                            fontSize: 9,
                            fontWeight: 800,
                            '& .MuiChip-label': { px: 0.6 },
                          }}
                        />
                      )}
                    </Box>
                  )}

                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      mb: 0.75,
                      pr: isSent ? 4.5 : 0,
                    }}
                  >
                    <Typography sx={{ fontWeight: 800, fontSize: 13, flex: 1, pr: 1, lineHeight: 1.3 }}>
                      {l.name}
                    </Typography>
                    <Typography sx={{ fontWeight: 900, fontSize: 13, whiteSpace: 'nowrap' }}>
                      ₹{(l.price * l.qty).toFixed(0)}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        color: 'primary.main',
                        bgcolor: alpha(theme.palette.primary.main, 0.08),
                        px: 0.75, py: 0.2,
                        borderRadius: 1,
                        fontSize: 11,
                      }}
                    >
                      ₹{Number(l.price).toFixed(0)} each
                    </Typography>

                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        bgcolor: alpha(theme.palette.action.selected, 0.5),
                        borderRadius: 2,
                        p: 0.25,
                      }}
                    >
                      <IconButton
                        size="small"
                        onClick={() => setLineQty(order.id, l.id, l.qty - 1)}
                        sx={{ width: 24, height: 24, color: 'text.secondary' }}
                      >
                        <RemoveRoundedIcon sx={{ fontSize: 14 }} />
                      </IconButton>
                      <Typography sx={{ width: 26, textAlign: 'center', fontWeight: 900, fontSize: 12 }}>
                        {l.qty}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={() => setLineQty(order.id, l.id, l.qty + 1)}
                        sx={{ width: 24, height: 24, color: 'primary.main' }}
                      >
                        <AddRoundedIcon sx={{ fontSize: 14 }} />
                      </IconButton>
                    </Box>
                  </Box>
                </Box>
              )
            })}
          </Stack>
        )}
      </Box>

      <Divider />

      {/* ── Bill summary + actions ────────────────────────────────────────── */}
      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {/* Totals */}
        <Box sx={{ bgcolor: alpha(theme.palette.background.default, 0.8), borderRadius: 2.5, p: 1.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>Subtotal</Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{subtotal.toLocaleString('en-IN')}</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>GST (5%)</Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{gst.toLocaleString('en-IN')}</Typography>
          </Box>
          <Divider sx={{ mb: 1, borderStyle: 'dashed' }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ fontWeight: 800 }}>Total</Typography>
            <Typography sx={{ fontWeight: 900, fontSize: 22, color: 'primary.main', letterSpacing: '-0.02em' }}>
              ₹{total.toLocaleString('en-IN')}
            </Typography>
          </Box>
        </Box>

        {/* Customer info */}
        <Stack direction="row" spacing={1}>
          <TextField
            size="small"
            placeholder="Customer name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            sx={{ flex: 1 }}
            InputProps={{
              startAdornment: <PersonRoundedIcon sx={{ fontSize: 16, color: 'action.active', mr: 0.5 }} />,
              sx: { borderRadius: 2.5, fontSize: 13 },
            }}
          />
          <TextField
            size="small"
            placeholder="Phone"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            sx={{ flex: 1 }}
            InputProps={{
              startAdornment: <PhoneRoundedIcon sx={{ fontSize: 16, color: 'action.active', mr: 0.5 }} />,
              sx: { borderRadius: 2.5, fontSize: 13 },
            }}
          />
        </Stack>

        {/* Payment mode */}
        <Select
          size="small"
          value={paymentMode}
          onChange={(e) => setPaymentMode(e.target.value)}
          sx={{ borderRadius: 2.5, fontWeight: 700 }}
          fullWidth
        >
          <MenuItem value="Cash">Cash</MenuItem>
          <MenuItem value="UPI">UPI / Digital</MenuItem>
          <MenuItem value="Card">Credit / Debit Card</MenuItem>
        </Select>

        {/* Action buttons */}
        <Stack direction="row" spacing={1}>
          <Button
            fullWidth
            variant={kdsCfg.variant}
            color={kdsCfg.color}
            size="large"
            startIcon={<kdsCfg.Icon sx={{ fontSize: '18px !important' }} />}
            disabled={kdsCfg.disabled}
            onClick={() => setKdsOpen(true)}
            sx={{
              borderRadius: 2.5,
              fontWeight: 800,
              py: 1.1,
              fontSize: 12,
              transition: 'all 0.2s',
              ...kdsCfg.sx,
            }}
          >
            {kdsCfg.label}
          </Button>

          <Tooltip
            title={settleBlocked ? 'Kitchen still preparing — click to collect prepaid payment now' : ''}
            arrow
            placement="top"
          >
            <span style={{ flex: 1, display: 'flex' }}>
              <Button
                fullWidth
                variant="contained"
                size="large"
                startIcon={settleBlocked ? <LockRoundedIcon /> : <DoneRoundedIcon />}
                disabled={!canSettle}
                onClick={() => setSettleOpen(true)}
                sx={{
                  borderRadius: 2.5, fontWeight: 800, py: 1.1, fontSize: 13,
                  ...(settleBlocked && {
                    bgcolor: 'warning.main',
                    '&:hover': { bgcolor: 'warning.dark' },
                  }),
                }}
              >
                {settleBlocked ? 'Pay Upfront' : 'Settle'}
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Box>

      {/* ══════════════════════════════════════════════════════════════════════
          KDS Confirmation Dialog
      ═══════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={kdsOpen}
        onClose={() => setKdsOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden' } }}
      >
        {/* Header */}
        <Box
          sx={{
            px: 3, pt: 3, pb: 2.5,
            background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
            color: '#fff',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
            <Box
              sx={{
                width: 40, height: 40, borderRadius: 2,
                bgcolor: 'rgba(255,255,255,0.18)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <KitchenRoundedIcon sx={{ fontSize: 22 }} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1.1 }}>
                {kdsSent ? 'Send Add-on to Kitchen?' : 'Send to Kitchen?'}
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.75 }}>
                {kdsSent
                  ? `${unsentLines.reduce((s, l) => s + l.qty, 0)} new item${unsentLines.reduce((s, l) => s + l.qty, 0) !== 1 ? 's' : ''} will be sent`
                  : 'This will send a KOT to the kitchen display'}
              </Typography>
            </Box>
          </Box>

          {orderMode === 'Dine-In' && table && (
            <Box
              sx={{
                display: 'inline-flex', alignItems: 'center', gap: 0.75,
                bgcolor: 'rgba(255,255,255,0.18)',
                borderRadius: 2, px: 1.5, py: 0.5,
              }}
            >
              <TableRestaurantRoundedIcon sx={{ fontSize: 15 }} />
              <Typography sx={{ fontWeight: 800, fontSize: 13 }}>{table.name}</Typography>
            </Box>
          )}
        </Box>

        <DialogContent sx={{ px: 3, pt: 2.5, pb: 1 }}>
          {(() => {
            const toSend = kdsSent ? unsentLines : (order?.lines ?? [])
            const totalQty = toSend.reduce((s, l) => s + l.qty, 0)
            return (
              <>
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 800, color: 'text.secondary',
                    textTransform: 'uppercase', letterSpacing: '0.08em',
                    fontSize: 10, display: 'block', mb: 1,
                  }}
                >
                  {totalQty} item{totalQty !== 1 ? 's' : ''} to send
                </Typography>
                <Stack spacing={0.75}>
                  {toSend.map((l) => (
                    <Box
                      key={l.id}
                      sx={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        py: 0.75, px: 1.25,
                        borderRadius: 2,
                        bgcolor: alpha(theme.palette.primary.main, 0.04),
                        border: '1px solid',
                        borderColor: alpha(theme.palette.primary.main, 0.08),
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box
                          sx={{
                            minWidth: 26, height: 22, borderRadius: 1,
                            bgcolor: 'primary.main', color: '#fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 11, fontWeight: 900,
                          }}
                        >
                          {l.qty}×
                        </Box>
                        <Typography sx={{ fontWeight: 700, fontSize: 13 }}>{l.name}</Typography>
                      </Box>
                      <Typography sx={{ fontWeight: 700, fontSize: 12, color: 'text.secondary' }}>
                        ₹{(l.price * l.qty).toFixed(0)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
                <Divider sx={{ mt: 2, mb: 1.5, borderStyle: 'dashed' }} />
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 13, color: 'text.secondary' }}>Total (incl. GST)</Typography>
                  <Typography sx={{ fontWeight: 900, fontSize: 14, color: 'primary.main' }}>
                    ₹{(subtotal + gst).toLocaleString('en-IN')}
                  </Typography>
                </Box>
              </>
            )
          })()}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3, pt: 1.5, gap: 1 }}>
          <Button
            fullWidth
            variant="outlined"
            onClick={() => setKdsOpen(false)}
            sx={{ borderRadius: 2.5, fontWeight: 800, py: 1 }}
          >
            Cancel
          </Button>
          <Button
            fullWidth
            variant="contained"
            startIcon={<KitchenRoundedIcon />}
            onClick={() => { sendKot(order.id); setKdsOpen(false) }}
            sx={{ borderRadius: 2.5, fontWeight: 800, py: 1 }}
          >
            Send to Kitchen
          </Button>
        </DialogActions>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════════════
          Settle Confirmation Dialog
      ═══════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={settleOpen}
        onClose={() => { setSettleOpen(false); setIsPrepaid(false) }}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden' } }}
      >
        {/* Header */}
        <Box
          sx={{
            px: 3, pt: 3, pb: 2.5,
            background: `linear-gradient(135deg, ${theme.palette.success.dark} 0%, ${theme.palette.success.main} 100%)`,
            color: '#fff',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
            <Box
              sx={{
                width: 40, height: 40, borderRadius: 2,
                bgcolor: 'rgba(255,255,255,0.18)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <PaymentsRoundedIcon sx={{ fontSize: 22 }} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1.1 }}>Settle Bill?</Typography>
              <Typography variant="caption" sx={{ opacity: 0.75 }}>
                {orderMode === 'Dine-In'
                  ? 'This will finalize the order and clear the table'
                  : 'This will finalize and close the order'}
              </Typography>
            </Box>
          </Box>

          {orderMode === 'Dine-In' && table && (
            <Box
              sx={{
                display: 'inline-flex', alignItems: 'center', gap: 0.75,
                bgcolor: 'rgba(255,255,255,0.18)',
                borderRadius: 2, px: 1.5, py: 0.5,
              }}
            >
              <TableRestaurantRoundedIcon sx={{ fontSize: 15 }} />
              <Typography sx={{ fontWeight: 800, fontSize: 13 }}>{table.name}</Typography>
            </Box>
          )}
        </Box>

        <DialogContent sx={{ px: 3, pt: 2.5, pb: 1 }}>
          {/* Bill breakdown */}
          <Box
            sx={{
              bgcolor: alpha(theme.palette.background.default, 0.8),
              borderRadius: 2.5, p: 1.75, mb: 2,
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                Subtotal ({itemCount} items)
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                ₹{subtotal.toLocaleString('en-IN')}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>GST (5%)</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{gst.toLocaleString('en-IN')}</Typography>
            </Box>
            <Divider sx={{ my: 1, borderStyle: 'dashed' }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography sx={{ fontWeight: 900, fontSize: 15 }}>Total</Typography>
              <Typography sx={{ fontWeight: 900, fontSize: 24, color: 'success.main', letterSpacing: '-0.03em' }}>
                ₹{total.toLocaleString('en-IN')}
              </Typography>
            </Box>
          </Box>

          {/* Payment & customer summary */}
          <Stack spacing={1}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>Payment via</Typography>
              <Chip label={paymentMode} color="primary" size="small" sx={{ fontWeight: 800 }} />
            </Box>
            {customerName.trim() && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>Customer</Typography>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{customerName.trim()}</Typography>
              </Box>
            )}
            {customerPhone.trim() && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>Phone</Typography>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{customerPhone.trim()}</Typography>
              </Box>
            )}
          </Stack>

          {/* Prepaid toggle — Dine-In only */}
          {orderMode === 'Dine-In' && (
            <Box
              sx={{
                mt: 2,
                p: 1.5,
                borderRadius: 2.5,
                border: '1.5px solid',
                borderColor: isPrepaid ? 'warning.main' : 'divider',
                bgcolor: isPrepaid ? alpha(theme.palette.warning.main, 0.05) : 'transparent',
                transition: 'all 0.2s',
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    checked={isPrepaid}
                    onChange={(e) => setIsPrepaid(e.target.checked)}
                    color="warning"
                    size="small"
                  />
                }
                label={
                  <Box sx={{ ml: 0.5 }}>
                    <Typography sx={{ fontWeight: 800, fontSize: 13, lineHeight: 1.2 }}>
                      Prepaid Payment
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.3 }}>
                      Collect payment before food is served
                    </Typography>
                  </Box>
                }
                sx={{ m: 0, alignItems: 'flex-start' }}
              />
              {isPrepaid && !kdsSent && (
                <Alert severity="info" sx={{ mt: 1.5, borderRadius: 2, py: 0.5, fontSize: 12 }}>
                  Order will be automatically sent to kitchen after payment is confirmed.
                </Alert>
              )}
              {isPrepaid && kdsSent && backendStatus !== 'READY' && (
                <Alert severity="warning" sx={{ mt: 1.5, borderRadius: 2, py: 0.5, fontSize: 12 }}>
                  Kitchen is still preparing — collecting payment early (prepaid).
                </Alert>
              )}
              {settleBlocked && !isPrepaid && (
                <Alert severity="error" sx={{ mt: 1.5, borderRadius: 2, py: 0.5, fontSize: 12 }}>
                  Kitchen hasn't served yet. Enable prepaid to collect payment now, or wait for food to be ready.
                </Alert>
              )}
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3, pt: 1.5, gap: 1 }}>
          <Button
            fullWidth
            variant="outlined"
            onClick={() => { setSettleOpen(false); setIsPrepaid(false) }}
            sx={{ borderRadius: 2.5, fontWeight: 800, py: 1 }}
          >
            Cancel
          </Button>
          <Button
            fullWidth
            variant="contained"
            color={isPrepaid ? 'warning' : 'success'}
            startIcon={isPrepaid ? <LockRoundedIcon /> : <DoneRoundedIcon />}
            disabled={settleBlocked && !isPrepaid}
            onClick={handleConfirmSettle}
            sx={{ borderRadius: 2.5, fontWeight: 800, py: 1 }}
          >
            {isPrepaid ? 'Confirm Prepaid' : 'Confirm Payment'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Success snackbar ──────────────────────────────────────────────── */}
      <Snackbar
        open={settleSnack}
        autoHideDuration={4000}
        onClose={() => setSettleSnack(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSettleSnack(false)}
          severity="success"
          variant="filled"
          icon={<CelebrationRoundedIcon />}
          sx={{ fontWeight: 800, borderRadius: 3, minWidth: 280 }}
        >
          ₹{settledTotal.toLocaleString('en-IN')} received via {settledMode}!
        </Alert>
      </Snackbar>
    </Box>
  )
}
