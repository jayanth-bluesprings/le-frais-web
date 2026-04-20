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
  Tabs,
  Tab,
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
  const setOrderMode = usePosStore((s) => s.actions.setOrderMode)
  const setPosView = usePosStore((s) => s.actions.setPosView)
  const setActiveTable = usePosStore((s) => s.actions.setActiveTable)


  const table = useMemo(() => tables.find((t) => t.id === activeTableId), [tables, activeTableId])
  const order = useMemo(() => {
    if (!table?.activeOrderId) return null
    return orders.find((o) => o.id === table.activeOrderId) || null
  }, [orders, table?.activeOrderId])

  const [paymentMode, setPaymentMode] = useState('Cash')
  const total = useMemo(() => calcTotal(order?.lines || []), [order?.lines])

  const handleOrderModeChange = (newMode) => {
    setOrderMode(newMode)
    if (newMode === 'Dine-In') {
      setPosView('tables')
    } else {
      setActiveTable(null) // Clear table focus for non-dine-in
      setPosView('menu')
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Top Navigation for Order Mode */}
      <Tabs
        value={orderMode}
        onChange={(_, v) => handleOrderModeChange(v)}
        variant="fullWidth"
        sx={{
          minHeight: 48,
          borderBottom: '1px solid',
          borderColor: 'divider',
          '& .MuiTabs-indicator': {
            height: 3,
            borderTopLeftRadius: 3,
            borderTopRightRadius: 3,
          },
          '& .MuiTab-root': {
            minHeight: 48,
            fontWeight: 800,
            textTransform: 'none',
            fontSize: 13,
            transition: 'all 0.2s',
          }
        }}
      >
        <Tab value="Dine-In" label="Dine-In" />
        <Tab value="PickUp" label="PickUp" />
        <Tab value="Delivery" label="Delivery" />
        <Tab value="Quick Bill" label="Fast Bill" />
      </Tabs>
      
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
            {order?.lines?.length || 0} items in cart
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
              <Paper
                key={l.id}
                elevation={0}
                sx={{
                  p: 1.5,
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'border-color 0.2s',
                  '&:hover': { borderColor: 'primary.main' }
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 800, fontSize: 13 }} noWrap>
                      {l.name}
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      ₹{Number(l.price).toFixed(0)}
                    </Typography>
                  </Box>
                  
                  <Box 
                    sx={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      bgcolor: alpha(theme.palette.divider, 0.4),
                      borderRadius: 2,
                      p: 0.25
                    }}
                  >
                    <IconButton
                      size="small"
                      onClick={() => setLineQty(order.id, l.id, l.qty - 1)}
                      sx={{ width: 24, height: 24 }}
                    >
                      <RemoveRoundedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                    <Typography sx={{ width: 24, textAlign: 'center', fontWeight: 900, fontSize: 12 }}>
                      {l.qty}
                    </Typography>
                    <IconButton
                      size="small"
                      onClick={() => setLineQty(order.id, l.id, l.qty + 1)}
                      sx={{ width: 24, height: 24 }}
                    >
                      <AddRoundedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                  
                  <Typography sx={{ width: 70, textAlign: 'right', fontWeight: 900, fontSize: 14 }}>
                    ₹{(l.price * l.qty).toFixed(0)}
                  </Typography>
                </Box>
              </Paper>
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
            Send KOT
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

