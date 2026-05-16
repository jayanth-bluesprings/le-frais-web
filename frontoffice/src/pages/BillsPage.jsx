import {
  Box, Card, CardContent, Typography, useTheme, alpha, Stack, Button, Grid,
  Tabs, Tab, Chip, Divider, Badge, IconButton, Tooltip,
} from '@mui/material'
import { BillsTable } from '../reports/BillsTable.jsx'
import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded'
import ReceiptRoundedIcon from '@mui/icons-material/ReceiptRounded'
import CurrencyRupeeRoundedIcon from '@mui/icons-material/CurrencyRupeeRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'
import DeliveryDiningRoundedIcon from '@mui/icons-material/DeliveryDiningRounded'
import TakeoutDiningRoundedIcon from '@mui/icons-material/TakeoutDiningRounded'
import TableRestaurantRoundedIcon from '@mui/icons-material/TableRestaurantRounded'
import AllInboxRoundedIcon from '@mui/icons-material/AllInboxRounded'
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded'
import { usePosStore } from '../state/posStore.js'
import { fetchOrderStatus } from '../data/api.js'
import { useMemo, useState, useEffect, useRef } from 'react'
import { parseISO, differenceInMinutes, subHours, format } from 'date-fns'

function StatCard({ icon, label, value, color }) {
  const theme = useTheme()
  const palette = theme.palette[color] || theme.palette.primary
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: '12px',
        bgcolor: alpha(palette.main, 0.06),
        border: `1px solid ${alpha(palette.main, 0.12)}`,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      <Box sx={{ p: 1, borderRadius: '8px', bgcolor: alpha(palette.main, 0.12), color: palette.main, display: 'flex' }}>
        {icon}
      </Box>
      <Box>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', lineHeight: 1.2 }}>
          {label}
        </Typography>
        <Typography variant="h6" sx={{ fontWeight: 900, color: palette.dark || palette.main, lineHeight: 1.2 }}>
          {value}
        </Typography>
      </Box>
    </Box>
  )
}

function orderTypeIcon(type) {
  if (!type) return <TableRestaurantRoundedIcon fontSize="small" />
  const t = type.toLowerCase()
  if (t.includes('delivery')) return <DeliveryDiningRoundedIcon fontSize="small" />
  if (t.includes('pickup') || t.includes('pick')) return <TakeoutDiningRoundedIcon fontSize="small" />
  return <TableRestaurantRoundedIcon fontSize="small" />
}

function handoverLabel(type) {
  if (!type) return 'Mark as Served'
  const t = type.toLowerCase()
  if (t.includes('delivery')) return 'Mark Dispatched'
  if (t.includes('pickup') || t.includes('pick')) return 'Mark Handed Over'
  return 'Mark as Served'
}

function ElapsedChip({ createdAt, now }) {
  const mins = differenceInMinutes(now, parseISO(createdAt))
  const urgency = mins >= 30 ? 'error' : mins >= 15 ? 'warning' : 'success'
  const label = mins < 1 ? 'Just now' : mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`
  return (
    <Chip
      size="small"
      icon={<AccessTimeRoundedIcon style={{ fontSize: 12 }} />}
      label={label}
      color={urgency}
      sx={{ fontWeight: 800, height: 22, fontSize: 11, borderRadius: 1.5 }}
    />
  )
}

const KDS_STATUS_LABEL = {
  PLACED:    { label: 'Sent to kitchen…',   color: 'info'    },
  ACCEPTED:  { label: 'Kitchen accepted',    color: 'success' },
  CONFIRMED: { label: 'Order confirmed',     color: 'success' },
  PREPARING: { label: 'Kitchen preparing…', color: 'warning' },
  READY:     { label: 'Ready!',              color: 'success' },
}

function LiveQueueCard({ bill, onMarkServed, now, orders }) {
  const theme = useTheme()
  const mins = differenceInMinutes(now, parseISO(bill.createdAt))
  const isUrgent = mins >= 30

  const isDeliveryOrPickup = bill.type === 'Delivery' || bill.type === 'PickUp'
  const order = isDeliveryOrPickup ? orders?.find((o) => o.id === bill.orderId) : null
  const kitchenStatus = order?.backendStatus ?? null
  const kitchenReady  = isDeliveryOrPickup && (kitchenStatus === 'READY' || kitchenStatus === 'COMPLETED')
  const canHandover   = !isDeliveryOrPickup || kitchenReady

  const ctaLabel = canHandover
    ? handoverLabel(bill.type)
    : kitchenStatus === 'PREPARING'                   ? 'Kitchen Preparing…'
    : kitchenStatus === 'ACCEPTED' || kitchenStatus === 'CONFIRMED' ? 'Kitchen Accepted…'
    : kitchenStatus                                    ? 'Sent to Kitchen…'
    : 'Awaiting Kitchen'

  return (
    <Card
      elevation={0}
      sx={{
        border: `1.5px solid ${isUrgent ? alpha(theme.palette.error.main, 0.35) : alpha(theme.palette.divider, 1)}`,
        borderRadius: '14px',
        overflow: 'visible',
        position: 'relative',
        transition: 'box-shadow 0.2s',
        '&:hover': { boxShadow: theme.shadows[4] },
        ...(isUrgent && {
          animation: 'urgentPulse 2s ease-in-out infinite',
          '@keyframes urgentPulse': {
            '0%, 100%': { boxShadow: `0 0 0 0 ${alpha(theme.palette.error.main, 0)}` },
            '50%':       { boxShadow: `0 0 0 4px ${alpha(theme.palette.error.main, 0.15)}` },
          },
        }),
      }}
    >
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        {/* Header row */}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
          <Box>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1 }}>
                #{bill.orderNumber ?? bill.billNo}
              </Typography>
              <Chip
                size="small"
                icon={orderTypeIcon(bill.type)}
                label={bill.tableName || bill.type || 'Walk-in'}
                sx={{ height: 20, fontSize: 10, fontWeight: 800, borderRadius: 1.5 }}
              />
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, mt: 0.3, display: 'block' }}>
              {bill.customerName || 'Walk-in'}{bill.phone ? ` · ${bill.phone}` : ''}
            </Typography>
          </Box>
          <ElapsedChip createdAt={bill.createdAt} now={now} />
        </Stack>

        <Divider sx={{ my: 1 }} />

        {/* Items list */}
        <Stack spacing={0.4} mb={1.5}>
          {(bill.lines || []).map((line, i) => (
            <Box key={i}>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {line.qty}× {line.name}
                </Typography>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  ₹{(line.price * line.qty).toFixed(0)}
                </Typography>
              </Stack>
              {line.notes && (
                <Typography variant="caption" sx={{ color: 'warning.main', fontStyle: 'italic', pl: 2 }}>
                  "{line.notes}"
                </Typography>
              )}
            </Box>
          ))}
        </Stack>

        {/* Amount + payment */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
          <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
            Total · {bill.paymentMode}
          </Typography>
          <Typography variant="body1" sx={{ fontWeight: 900, color: 'primary.main' }}>
            ₹{Number(bill.amount).toFixed(0)}
          </Typography>
        </Stack>

        {/* Kitchen status chip — Delivery/PickUp only */}
        {isDeliveryOrPickup && kitchenStatus && (
          <Box mb={1.5}>
            <Chip
              size="small"
              label={KDS_STATUS_LABEL[kitchenStatus]?.label ?? kitchenStatus}
              color={KDS_STATUS_LABEL[kitchenStatus]?.color ?? 'default'}
              sx={{
                fontWeight: 800, fontSize: 11, height: 22, borderRadius: 1.5,
                ...(kitchenReady && {
                  animation: 'readyPulse 2s ease-in-out infinite',
                  '@keyframes readyPulse': {
                    '0%,100%': { boxShadow: `0 0 0 0 ${alpha(theme.palette.success.main, 0)}` },
                    '50%':     { boxShadow: `0 0 0 4px ${alpha(theme.palette.success.main, 0.3)}` },
                  },
                }),
              }}
            />
          </Box>
        )}
        {isDeliveryOrPickup && !kitchenStatus && (
          <Box mb={1.5}>
            <Chip size="small" label="Awaiting kitchen…" color="default"
              sx={{ fontWeight: 700, fontSize: 11, height: 22, borderRadius: 1.5, opacity: 0.6 }} />
          </Box>
        )}

        {/* CTA */}
        <Button
          variant="contained"
          color={!canHandover ? 'warning' : isUrgent ? 'error' : 'success'}
          fullWidth
          disabled={!canHandover}
          startIcon={<CheckCircleRoundedIcon />}
          onClick={() => canHandover && onMarkServed(bill.id)}
          sx={{
            borderRadius: '8px',
            fontWeight: 800,
            textTransform: 'none',
            fontSize: 13,
          }}
        >
          {ctaLabel}
        </Button>
      </CardContent>
    </Card>
  )
}

function EmptyQueue() {
  const theme = useTheme()
  return (
    <Box
      sx={{
        py: 10,
        textAlign: 'center',
        color: 'text.secondary',
        border: `2px dashed ${alpha(theme.palette.success.main, 0.25)}`,
        borderRadius: '16px',
        bgcolor: alpha(theme.palette.success.main, 0.03),
      }}
    >
      <CheckCircleRoundedIcon sx={{ fontSize: 56, color: 'success.light', mb: 1.5 }} />
      <Typography variant="h6" sx={{ fontWeight: 900, color: 'success.main' }}>
        All Caught Up!
      </Typography>
      <Typography variant="body2" sx={{ mt: 0.5 }}>
        No pending handovers. Every order has been served.
      </Typography>
    </Box>
  )
}

export function BillsPage() {
  const bills                = usePosStore((s) => s.bills)
  const orders               = usePosStore((s) => s.orders)
  const markHandedOver       = usePosStore((s) => s.actions.markHandedOver)
  const [tab, setTab]        = useState(0)
  const [now, setNow]        = useState(() => new Date())

  // Refresh elapsed times every 30 seconds
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  // Poll kitchen status for Delivery/PickUp orders still in Live Queue
  const liveDeliveryIdsKey = useMemo(
    () => bills
      .filter((b) => !b.handedOver && (b.type === 'Delivery' || b.type === 'PickUp') && b.orderId)
      .map((b) => b.orderId).join(','),
    [bills],
  )
  useEffect(() => {
    if (!liveDeliveryIdsKey) return
    let active = true
    const poll = async () => {
      if (!active) return
      const { orders: cur, actions } = usePosStore.getState()
      for (const orderId of liveDeliveryIdsKey.split(',')) {
        const o = cur.find((x) => x.id === orderId)
        if (!o || ['READY', 'COMPLETED', 'CANCELLED'].includes(o.backendStatus)) continue
        try {
          const data = await fetchOrderStatus(orderId)
          if (!active) return
          const s = data?.data?.status
          if (s && s !== o.backendStatus) actions.setOrderBackendStatus(orderId, s)
        } catch { /* network error */ }
      }
    }
    poll()
    const id = setInterval(poll, 10_000)
    return () => { active = false; clearInterval(id) }
  }, [liveDeliveryIdsKey])

  const todayStr = new Date().toISOString().slice(0, 10)
  const todayBills = useMemo(
    () => bills.filter((b) => b.createdAt?.startsWith(todayStr)),
    [bills, todayStr],
  )
  const todayRevenue = useMemo(
    () => todayBills.reduce((s, b) => s + Number(b.amount || 0), 0),
    [todayBills],
  )
  const avgTicket = todayBills.length > 0 ? Math.round(todayRevenue / todayBills.length) : 0

  const topPayment = useMemo(() => {
    const counts = {}
    todayBills.forEach((b) => { counts[b.paymentMode] = (counts[b.paymentMode] || 0) + 1 })
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—'
  }, [todayBills])

  const fourHoursAgo = subHours(now, 4)
  const liveQueue = useMemo(
    () => bills.filter((b) => b.handedOver === false && parseISO(b.createdAt) > fourHoursAgo),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bills, now],
  )
  const urgentCount = useMemo(
    () => liveQueue.filter((b) => differenceInMinutes(now, parseISO(b.createdAt)) >= 15).length,
    [liveQueue, now],
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>Bills & Payments</Typography>
          <Typography variant="body2" color="text.secondary">
            Handover queue and complete log of all settled orders.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<FileDownloadRoundedIcon />}
          sx={{ borderRadius: '10px', fontWeight: 800, textTransform: 'none' }}
        >
          Export
        </Button>
      </Box>

      {/* Today's stats */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard icon={<ReceiptRoundedIcon fontSize="small" />} label="Today's Bills" value={todayBills.length} color="primary" />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard icon={<CurrencyRupeeRoundedIcon fontSize="small" />} label="Today's Revenue" value={`₹${todayRevenue.toLocaleString('en-IN')}`} color="success" />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard icon={<TrendingUpRoundedIcon fontSize="small" />} label="Avg. Bill Value" value={`₹${avgTicket.toLocaleString('en-IN')}`} color="info" />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard icon={<PaymentsRoundedIcon fontSize="small" />} label="Top Payment Mode" value={topPayment} color="warning" />
        </Grid>
      </Grid>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ minHeight: 42 }}>
          <Tab
            icon={
              urgentCount > 0
                ? <Badge badgeContent={urgentCount} color="error"><NotificationsActiveRoundedIcon fontSize="small" /></Badge>
                : <AllInboxRoundedIcon fontSize="small" />
            }
            iconPosition="start"
            label={
              <Stack direction="row" alignItems="center" spacing={1}>
                <span>Live Queue</span>
                {liveQueue.length > 0 && (
                  <Chip size="small" label={liveQueue.length} color="primary" sx={{ height: 18, fontSize: 10, fontWeight: 900 }} />
                )}
              </Stack>
            }
            sx={{ minHeight: 42, textTransform: 'none', fontWeight: 800 }}
          />
          <Tab
            icon={<ReceiptRoundedIcon fontSize="small" />}
            iconPosition="start"
            label="All Bills"
            sx={{ minHeight: 42, textTransform: 'none', fontWeight: 800 }}
          />
        </Tabs>
      </Box>

      {/* Live Queue panel */}
      {tab === 0 && (
        <Box>
          {liveQueue.length === 0 ? (
            <EmptyQueue />
          ) : (
            <Grid container spacing={2}>
              {liveQueue.map((bill) => (
                <Grid key={bill.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                  <LiveQueueCard bill={bill} onMarkServed={markHandedOver} now={now} orders={orders} />
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      )}

      {/* All Bills panel */}
      {tab === 1 && (
        <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
          <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
            <BillsTable />
          </CardContent>
        </Card>
      )}
    </Box>
  )
}
