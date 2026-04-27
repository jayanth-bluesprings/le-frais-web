import {
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  useTheme,
  alpha,
  Paper,
} from '@mui/material'
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import ShoppingCartRoundedIcon from '@mui/icons-material/ShoppingCartRounded'
import ReceiptRoundedIcon from '@mui/icons-material/ReceiptRounded'
import DoneRoundedIcon from '@mui/icons-material/DoneRounded'
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded'
import { useMemo, useState } from 'react'
import { usePosStore } from '../state/posStore.js'

function calcTotal(lines) {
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
  const total = useMemo(() => calcTotal(order?.lines || []), [order])
  const itemCount = useMemo(() => calcItemCount(order?.lines || []), [order])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Order Header */}
      <Box sx={{ p: 2.5, pb: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box 
          sx={{ 
            width: 40, 
            height: 40, 
            borderRadius: 2, 
            bgcolor: alpha(theme.palette.primary.main, 0.1),
            color: 'primary.main',
            display: 'grid',
            placeItems: 'center'
          }}
        >
          <ShoppingCartRoundedIcon fontSize="small" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.2 }}>
            {orderMode === 'Dine-In' ? table?.name || 'Select Table' : `${orderMode} Order`}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {itemCount} items in cart
          </Typography>
        </Box>
        {order?.status === 'running' ? (
          <Chip
            size="small"
            label="Running"
            color="success"
            sx={{ fontWeight: 800, height: 24 }}
          />
        ) : (
          <Button
            size="small"
            variant="contained"
            disabled={orderMode === 'Dine-In' && !table}
            onClick={() => ensureRunningOrder(activeTableId || 'walk_in')}
            sx={{ borderRadius: 2, px: 2, fontWeight: 800 }}
          >
            Start
          </Button>
        )}
      </Box>

      <Divider />

      {/* Cart Items */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 2, bgcolor: alpha(theme.palette.background.default, 0.5) }}>
        {!order || order.lines.length === 0 ? (
          <Box 
            sx={{ 
              height: '100%', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'text.secondary',
              opacity: 0.6,
              gap: 1
            }}
          >
            <Box sx={{ p: 2, borderRadius: '50%', bgcolor: 'divider' }}>
              <ReceiptRoundedIcon sx={{ fontSize: 32 }} />
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>Your plate is empty</Typography>
          </Box>
        ) : (
          <Stack spacing={1.5}>
            {order.lines.map((l) => (
              <Box
                key={l.id}
                sx={{
                  p: 1.25,
                  borderRadius: 3,
                  bgcolor: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'all 0.2s',
                  '&:hover': { borderColor: 'primary.main', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: 13, flex: 1, pr: 1, lineHeight: 1.2 }}>
                    {l.name}
                  </Typography>
                  <Typography sx={{ fontWeight: 900, fontSize: 13, color: 'text.primary' }}>
                    ₹{(l.price * l.qty).toFixed(0)}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.08), px: 1, py: 0.25, borderRadius: 1 }}>
                    ₹{Number(l.price).toFixed(0)}
                  </Typography>
                  
                  <Box 
                    sx={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      bgcolor: alpha(theme.palette.action.selected, 0.6),
                      borderRadius: '10px',
                      p: 0.25
                    }}
                  >
                    <IconButton
                      size="small"
                      onClick={() => setLineQty(order.id, l.id, l.qty - 1)}
                      sx={{ width: 26, height: 26, color: 'text.secondary' }}
                    >
                      <RemoveRoundedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                    <Typography sx={{ width: 28, textAlign: 'center', fontWeight: 900, fontSize: 12 }}>
                      {l.qty}
                    </Typography>
                    <IconButton
                      size="small"
                      onClick={() => setLineQty(order.id, l.id, l.qty + 1)}
                      sx={{ width: 26, height: 26, color: 'primary.main' }}
                    >
                      <AddRoundedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                </Box>
              </Box>
            ))}
          </Stack>
        )}
      </Box>

      <Divider />

      {/* Settle Section */}
      <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography sx={{ fontWeight: 700, color: 'text.secondary' }}>Sub Total</Typography>
          <Box sx={{ flex: 1 }} />
          <Typography sx={{ fontWeight: 900, fontSize: 24, color: 'primary.main', letterSpacing: '-0.02em' }}>
            ₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5}>
          <Select
            size="small"
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value)}
            sx={{ flex: 1, borderRadius: 3, fontWeight: 700 }}
          >
            <MenuItem value="Cash">Cash</MenuItem>
            <MenuItem value="UPI">UPI / Digital</MenuItem>
            <MenuItem value="Card">Credit Card</MenuItem>
          </Select>
          <TextField 
            size="small" 
            placeholder="Customer Details" 
            sx={{ flex: 1.5, '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
          />
        </Stack>

        <Stack direction="row" spacing={1.5}>
          <Button
            fullWidth
            variant="outlined"
            size="large"
            disabled={!order || order.lines.length === 0}
            onClick={() => sendKot(order.id)}
            sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none', py: 1.25 }}
          >
            Send to KDS
          </Button>
          <Button
            fullWidth
            variant="contained"
            size="large"
            startIcon={<DoneRoundedIcon />}
            disabled={!order || order.lines.length === 0}
            onClick={() => settleOrder(order.id, paymentMode)}
            sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none', py: 1.25 }}
          >
            Settle Bill
          </Button>
        </Stack>
      </Box>
    </Box>
  )
}

