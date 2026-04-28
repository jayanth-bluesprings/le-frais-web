import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  useTheme,
  alpha,
} from '@mui/material'
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import ShoppingCartRoundedIcon from '@mui/icons-material/ShoppingCartRounded'
import ReceiptRoundedIcon from '@mui/icons-material/ReceiptRounded'
import DoneRoundedIcon from '@mui/icons-material/DoneRounded'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded'
import TableRestaurantRoundedIcon from '@mui/icons-material/TableRestaurantRounded'
import KitchenRoundedIcon from '@mui/icons-material/KitchenRounded'
import { useMemo, useState } from 'react'
import { usePosStore } from '../state/posStore.js'

const GST_RATE = 0.05

function calcSubtotal(lines) {
  return lines.reduce((s, l) => s + l.price * l.qty, 0)
}

function calcItemCount(lines) {
  return lines.reduce((s, l) => s + l.qty, 0)
}

export function OrderPanel() {
  const theme = useTheme()
  const activeTableId = usePosStore((s) => s.ui.activeTableId)
  const tables = usePosStore((s) => s.tables)
  const orders = usePosStore((s) => s.orders)
  const setLineQty = usePosStore((s) => s.actions.setLineQty)
  const ensureRunningOrder = usePosStore((s) => s.actions.ensureRunningOrder)
  const sendKot = usePosStore((s) => s.actions.sendKot)
  const settleOrder = usePosStore((s) => s.actions.settleOrder)
  const orderMode = usePosStore((s) => s.ui.orderMode)

  const table = useMemo(() => tables.find((t) => t.id === activeTableId), [tables, activeTableId])
  const order = useMemo(() => {
    const activeOrderId = table?.activeOrderId
    if (!activeOrderId) return null
    return orders.find((o) => o.id === activeOrderId) || null
  }, [orders, table])

  const [paymentMode, setPaymentMode] = useState('Cash')
  const [trackedOrderId, setTrackedOrderId] = useState(order?.id)
  const [customerName, setCustomerName] = useState(order?.customer?.name || '')
  const [customerPhone, setCustomerPhone] = useState(order?.customer?.phone || '')
  const [kdsConfirmOpen, setKdsConfirmOpen] = useState(false)

  // Reset customer fields when order changes (derived state during render)
  if (order?.id !== trackedOrderId) {
    setTrackedOrderId(order?.id)
    setCustomerName(order?.customer?.name || '')
    setCustomerPhone(order?.customer?.phone || '')
  }

  const subtotal = useMemo(() => calcSubtotal(order?.lines || []), [order])
  const gst = Math.round(subtotal * GST_RATE)
  const total = subtotal + gst
  const itemCount = useMemo(() => calcItemCount(order?.lines || []), [order])

  const hasItems = order && order.lines.length > 0

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Order Header */}
      <Box sx={{ px: 2.5, py: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: 2,
            bgcolor: alpha(theme.palette.primary.main, 0.1),
            color: 'primary.main',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <ShoppingCartRoundedIcon fontSize="small" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.2 }}>
            {orderMode === 'Dine-In' ? table?.name || 'Select Table' : `${orderMode} Order`}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {itemCount > 0 ? `${itemCount} item${itemCount !== 1 ? 's' : ''} in cart` : 'Cart is empty'}
          </Typography>
        </Box>
        {order?.status === 'running' ? (
          <Chip size="small" label="Running" color="success" sx={{ fontWeight: 800, height: 22, fontSize: 11 }} />
        ) : (
          <Button
            size="small"
            variant="contained"
            disabled={orderMode === 'Dine-In' && !table}
            onClick={() => ensureRunningOrder(activeTableId || 'walk_in')}
            sx={{ borderRadius: 2, px: 2, fontWeight: 800, fontSize: 12 }}
          >
            Start
          </Button>
        )}
      </Box>

      <Divider />

      {/* Cart Items */}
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
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              Your plate is empty
            </Typography>
            <Typography variant="caption" sx={{ textAlign: 'center', px: 2 }}>
              Select a table and add items from the menu
            </Typography>
          </Box>
        ) : (
          <Stack spacing={1}>
            {order.lines.map((l) => (
              <Box
                key={l.id}
                sx={{
                  p: 1.25,
                  borderRadius: 2.5,
                  bgcolor: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'border-color 0.2s',
                  '&:hover': { borderColor: 'primary.main' },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 0.75 }}>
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
                      px: 0.75,
                      py: 0.2,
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
            ))}
          </Stack>
        )}
      </Box>

      <Divider />

      {/* Bill Summary + Actions */}
      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {/* Totals */}
        <Box sx={{ bgcolor: alpha(theme.palette.background.default, 0.8), borderRadius: 2.5, p: 1.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              Subtotal
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              ₹{subtotal.toLocaleString('en-IN')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              GST (5%)
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              ₹{gst.toLocaleString('en-IN')}
            </Typography>
          </Box>
          <Divider sx={{ mb: 1, borderStyle: 'dashed' }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ fontWeight: 800 }}>Total</Typography>
            <Typography
              sx={{
                fontWeight: 900,
                fontSize: 22,
                color: 'primary.main',
                letterSpacing: '-0.02em',
              }}
            >
              ₹{total.toLocaleString('en-IN')}
            </Typography>
          </Box>
        </Box>

        {/* Customer Info */}
        <Stack direction="row" spacing={1}>
          <TextField
            size="small"
            placeholder="Customer name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            sx={{ flex: 1 }}
            InputProps={{
              startAdornment: (
                <PersonRoundedIcon sx={{ fontSize: 16, color: 'action.active', mr: 0.5 }} />
              ),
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
              startAdornment: (
                <PhoneRoundedIcon sx={{ fontSize: 16, color: 'action.active', mr: 0.5 }} />
              ),
              sx: { borderRadius: 2.5, fontSize: 13 },
            }}
          />
        </Stack>

        {/* Payment Mode */}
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

        {/* Action Buttons */}
        <Stack direction="row" spacing={1}>
          <Button
            fullWidth
            variant="outlined"
            size="large"
            startIcon={<SendRoundedIcon />}
            disabled={!hasItems}
            onClick={() => setKdsConfirmOpen(true)}
            sx={{ borderRadius: 2.5, fontWeight: 800, py: 1.1, fontSize: 13 }}
          >
            Send KDS
          </Button>
          <Button
            fullWidth
            variant="contained"
            size="large"
            startIcon={<DoneRoundedIcon />}
            disabled={!hasItems}
            onClick={() =>
              settleOrder(order.id, paymentMode, {
                name: customerName.trim(),
                phone: customerPhone.trim(),
              })
            }
            sx={{ borderRadius: 2.5, fontWeight: 800, py: 1.1, fontSize: 13 }}
          >
            Settle
          </Button>
        </Stack>
      </Box>

      {/* KDS Confirmation Dialog */}
      <Dialog
        open={kdsConfirmOpen}
        onClose={() => setKdsConfirmOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden' } }}
      >
        {/* Coloured header strip */}
        <Box
          sx={{
            px: 3,
            pt: 3,
            pb: 2.5,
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
                Send to Kitchen?
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.75 }}>
                This will send a KOT to the kitchen display
              </Typography>
            </Box>
          </Box>

          {/* Table badge — only for Dine-In */}
          {orderMode === 'Dine-In' && table && (
            <Box
              sx={{
                display: 'inline-flex', alignItems: 'center', gap: 0.75,
                bgcolor: 'rgba(255,255,255,0.18)',
                borderRadius: 2, px: 1.5, py: 0.5,
              }}
            >
              <TableRestaurantRoundedIcon sx={{ fontSize: 15 }} />
              <Typography sx={{ fontWeight: 800, fontSize: 13 }}>
                {table.name}
              </Typography>
            </Box>
          )}
        </Box>

        <DialogContent sx={{ px: 3, pt: 2.5, pb: 1 }}>
          {/* Item count summary */}
          <Typography variant="caption" sx={{
            fontWeight: 800, color: 'text.secondary',
            textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: 10,
            display: 'block', mb: 1,
          }}>
            {itemCount} item{itemCount !== 1 ? 's' : ''} to send
          </Typography>

          {/* Line items list */}
          <Stack spacing={0.75}>
            {order?.lines.map((l) => (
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
            <Typography sx={{ fontWeight: 700, fontSize: 13, color: 'text.secondary' }}>Total</Typography>
            <Typography sx={{ fontWeight: 900, fontSize: 14, color: 'primary.main' }}>
              ₹{(subtotal + Math.round(subtotal * GST_RATE)).toLocaleString('en-IN')}
            </Typography>
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3, pt: 1.5, gap: 1 }}>
          <Button
            fullWidth
            variant="outlined"
            onClick={() => setKdsConfirmOpen(false)}
            sx={{ borderRadius: 2.5, fontWeight: 800, py: 1 }}
          >
            Cancel
          </Button>
          <Button
            fullWidth
            variant="contained"
            startIcon={<KitchenRoundedIcon />}
            onClick={() => {
              sendKot(order.id)
              setKdsConfirmOpen(false)
            }}
            sx={{ borderRadius: 2.5, fontWeight: 800, py: 1 }}
          >
            Send to Kitchen
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
