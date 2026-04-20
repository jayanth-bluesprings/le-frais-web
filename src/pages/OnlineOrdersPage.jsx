import {
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useTheme,
  alpha,
  Card,
  CardContent,
  Avatar,
  Badge,
} from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'
import PrintRoundedIcon from '@mui/icons-material/PrintRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord'
import ShoppingCartRoundedIcon from '@mui/icons-material/ShoppingCartRounded'
import { useMemo, useState } from 'react'
import { format } from 'date-fns'

const ORDER_STATES = ['New', 'Running', 'Food Ready', 'Completed', 'Cancelled']

const PLATFORMS = [
  { key: 'zomato', label: 'Zomato', color: '#e53935' },
  { key: 'swiggy', label: 'Swiggy', color: '#f97316' },
  { key: 'ondc', label: 'ONDC', color: '#16a34a' },
  { key: 'smiles', label: 'Smiles', color: '#8b5cf6' },
  { key: 'magic', label: 'MagicPin', color: '#06b6d4' },
  { key: 'other', label: 'Other', color: '#64748b' },
]

const MOCK_ORDERS = [
  {
    id: 'ORD-7712',
    platform: 'zomato',
    state: 'New',
    customer: 'Rahul Khanna',
    items: [
      { name: 'Chicken Fried Momos', qty: 2, price: 120 },
      { name: 'Blue Curacao', qty: 1, price: 110 },
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ORD-8109',
    platform: 'swiggy',
    state: 'Running',
    customer: 'Priya Sharma',
    items: [{ name: 'French Fries Plain', qty: 2, price: 80 }],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ORD-9201',
    platform: 'ondc',
    state: 'Food Ready',
    customer: 'Amit Singh',
    items: [{ name: 'Paneer Tikka Roll', qty: 1, price: 180 }],
    createdAt: new Date().toISOString(),
  },
]

function calcAmount(items) {
  return items.reduce((s, i) => s + i.qty * i.price, 0)
}

function PlatformBadge({ platformKey, active }) {
  const p = PLATFORMS.find((x) => x.key === platformKey) || PLATFORMS[PLATFORMS.length - 1]
  const theme = useTheme()
  
  return (
    <Box
      sx={{
        width: 48,
        height: 48,
        borderRadius: 3,
        bgcolor: alpha(p.color, active ? 1 : 0.1),
        color: active ? '#fff' : p.color,
        display: 'grid',
        placeItems: 'center',
        fontWeight: 900,
        fontSize: 18,
        transition: 'all 0.2s',
        border: active ? 'none' : `1px solid ${alpha(p.color, 0.2)}`,
        boxShadow: active ? `0 8px 16px -4px ${alpha(p.color, 0.4)}` : 'none',
        '&:hover': {
          bgcolor: active ? p.color : alpha(p.color, 0.15),
          transform: 'translateY(-2px)'
        }
      }}
    >
      {p.label.substring(0, 1).toUpperCase()}
    </Box>
  )
}

export function OnlineOrdersPage() {
  const theme = useTheme()
  const [stateFilter, setStateFilter] = useState('New')
  const [platformFilter, setPlatformFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [selectedId, setSelectedId] = useState(null)

  const orders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return MOCK_ORDERS.filter((o) => (stateFilter ? o.state === stateFilter : true))
      .filter((o) => (platformFilter === 'all' ? true : o.platform === platformFilter))
      .filter((o) => (!q ? true : o.customer.toLowerCase().includes(q) || o.id.toLowerCase().includes(q)))
      .filter((o) => format(new Date(o.createdAt), 'yyyy-MM-dd') === date)
  }, [stateFilter, platformFilter, search, date])

  const selected = useMemo(() => {
    return orders.find((o) => o.id === selectedId) || orders[0] || null
  }, [orders, selectedId])

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 300px) 1fr minmax(380px, 420px)', gap: 3, height: 'calc(100vh - 120px)' }}>
      {/* Left Column: Command Center Filters */}
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2.5 }}>
          <Button
            fullWidth
            variant="contained"
            startIcon={<SettingsRoundedIcon />}
            sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none', py: 1.25 }}
          >
            Terminal Settings
          </Button>
          
          <Box sx={{ mt: 3, p: 2, borderRadius: 3, bgcolor: alpha(theme.palette.error.main, 0.05), border: `1px solid ${alpha(theme.palette.error.main, 0.1)}` }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <AccessTimeRoundedIcon color="error" sx={{ fontSize: 18 }} />
              <Typography sx={{ fontWeight: 900, color: 'error.main', letterSpacing: '0.1em' }}>RETRY IN</Typography>
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 900, color: 'error.main', fontVariantNumeric: 'tabular-nums' }}>
              00:00:42
            </Typography>
          </Box>
        </Box>
        
        <Divider />
        
        <Box sx={{ p: 2.5, flex: 1, overflow: 'auto' }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.1em', mb: 2, display: 'block' }}>
            Filter by status
          </Typography>
          <Stack spacing={1}>
            {ORDER_STATES.map((s) => (
              <Button
                key={s}
                fullWidth
                variant={s === stateFilter ? 'contained' : 'text'}
                onClick={() => setStateFilter(s)}
                sx={{
                  justifyContent: 'flex-start',
                  textTransform: 'none',
                  borderRadius: 2.5,
                  fontWeight: 700,
                  px: 2,
                  py: 1,
                  bgcolor: s === stateFilter ? 'primary.main' : 'transparent',
                  color: s === stateFilter ? 'primary.contrastText' : 'text.secondary',
                  '&:hover': { bgcolor: s === stateFilter ? 'primary.dark' : alpha(theme.palette.primary.main, 0.05) }
                }}
              >
                {s}
              </Button>
            ))}
          </Stack>

          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.1em', mt: 4, mb: 2, display: 'block' }}>
            Filter by platform
          </Typography>
          <Grid container spacing={1.5}>
            {PLATFORMS.map((p) => (
              <Grid item xs={4} key={p.key}>
                <IconButton 
                  onClick={() => setPlatformFilter(p.key === platformFilter ? 'all' : p.key)}
                  sx={{ p: 0, borderRadius: 3 }}
                >
                  <PlatformBadge platformKey={p.key} active={platformFilter === p.key} />
                </IconButton>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Card>

      {/* Middle Column: Active Order Queue */}
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2.5, display: 'flex', gap: 2 }}>
          <TextField
            size="small"
            fullWidth
            placeholder="Search active orders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              sx: { borderRadius: 3, bgcolor: 'background.default' }
            }}
          />
          <TextField
            size="small"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            sx={{ width: 160, '& .MuiOutlinedInput-root': { borderRadius: 3, bgcolor: 'background.default' } }}
          />
        </Box>
        <Divider />

        <Box sx={{ flex: 1, overflow: 'auto', p: 2.5, bgcolor: alpha(theme.palette.background.default, 0.5) }}>
          {orders.length === 0 ? (
            <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', opacity: 0.5 }}>
              <Box sx={{ textAlign: 'center' }}>
                <Avatar sx={{ width: 80, height: 80, mx: 'auto', mb: 2, bgcolor: 'divider' }}>
                  <ShoppingCartRoundedIcon sx={{ fontSize: 32, color: 'text.secondary' }} />
                </Avatar>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>No Orders Found</Typography>
                <Typography variant="body2">No active orders matching your current filters.</Typography>
              </Box>
            </Box>
          ) : (
            <Stack spacing={2}>
              {orders.map((o) => {
                const isActive = o.id === selected?.id
                const platform = PLATFORMS.find(p => p.key === o.platform)
                return (
                  <Button
                    key={o.id}
                    onClick={() => setSelectedId(o.id)}
                    sx={{
                      p: 0,
                      display: 'block',
                      textAlign: 'left',
                      textTransform: 'none',
                      borderRadius: 4,
                      overflow: 'hidden',
                      transition: 'all 0.2s',
                      bgcolor: isActive ? 'background.paper' : 'transparent',
                      border: '2px solid',
                      borderColor: isActive ? 'primary.main' : 'transparent',
                      boxShadow: isActive ? `0 12px 24px -8px ${alpha(theme.palette.primary.main, 0.2)}` : 'none',
                      '&:hover': { bgcolor: isActive ? 'background.paper' : alpha(theme.palette.primary.main, 0.02) }
                    }}
                  >
                    <Paper elevation={0} sx={{ p: 2, bgcolor: 'transparent' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <PlatformBadge platformKey={o.platform} active />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <Typography sx={{ fontWeight: 900, fontSize: 16 }}>{o.customer}</Typography>
                            <Chip 
                              label={o.state} 
                              size="small" 
                              sx={{ 
                                height: 20, 
                                fontSize: 10, 
                                fontWeight: 900, 
                                bgcolor: alpha(platform.color, 0.1), 
                                color: platform.color,
                                border: 'none'
                              }} 
                            />
                          </Box>
                          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            {o.id} • {format(new Date(o.createdAt), 'dd MMM, h:mm a')}
                          </Typography>
                        </Box>
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography sx={{ fontWeight: 900, fontSize: 18, color: 'primary.main' }}>
                            ₹{calcAmount(o.items).toFixed(2)}
                          </Typography>
                          <Typography variant="caption" sx={{ fontWeight: 800, color: 'success.main' }}>PAID</Typography>
                        </Box>
                      </Box>
                    </Paper>
                  </Button>
                )
              })}
            </Stack>
          )}
        </Box>
      </Card>

      {/* Right Column: Order Details & Controls */}
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>Order Details</Typography>
            <Typography variant="caption" color="text.secondary">Review items and take action</Typography>
          </Box>
          <IconButton sx={{ borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
            <TuneRoundedIcon fontSize="small" />
          </IconButton>
        </Box>
        <Divider />

        <Box sx={{ flex: 1, overflow: 'auto', p: 2.5 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 800, color: 'text.secondary', border: 'none' }}>ITEM</TableCell>
                <TableCell align="center" sx={{ fontWeight: 800, color: 'text.secondary', border: 'none' }}>QTY</TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, color: 'text.secondary', border: 'none' }}>AMT</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(selected?.items || []).map((it) => (
                <TableRow key={it.name}>
                  <TableCell sx={{ fontWeight: 700, py: 1.5 }}>{it.name}</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>{it.qty}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 900 }}>₹{(it.qty * it.price).toFixed(0)}</TableCell>
                </TableRow>
              ))}
              {!selected && (
                <TableRow>
                  <TableCell colSpan={3} sx={{ py: 10, textAlign: 'center', color: 'text.secondary' }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>Select an order from the queue</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>

        <Divider />
        
        <Box sx={{ p: 2.5, bgcolor: alpha(theme.palette.background.default, 0.5) }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.1em', mb: 1.5, display: 'block' }}>
            Order Lifecycle
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
            {['Prep', 'Ready', 'Dispatch', 'Done'].map((step, idx) => (
              <Box key={step} sx={{ textAlign: 'center', flex: 1 }}>
                <Box 
                  sx={{ 
                    width: 32, 
                    height: 32, 
                    borderRadius: '50%', 
                    mx: 'auto', 
                    mb: 1, 
                    display: 'grid', 
                    placeItems: 'center',
                    bgcolor: idx < 2 ? 'primary.main' : 'divider',
                    color: idx < 2 ? '#fff' : 'text.disabled'
                  }}
                >
                  <CheckCircleRoundedIcon sx={{ fontSize: 18 }} />
                </Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: idx < 2 ? 'text.primary' : 'text.disabled' }}>{step}</Typography>
              </Box>
            ))}
          </Box>

          <Stack spacing={1.5}>
            <Button
              fullWidth
              variant="contained"
              disabled={!selected}
              sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none', py: 1.5 }}
            >
              Acknowledge & Process Order
            </Button>
            <Stack direction="row" spacing={1.5}>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<PrintRoundedIcon />}
                disabled={!selected}
                sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none', py: 1 }}
              >
                KOT
              </Button>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<ReceiptLongRoundedIcon />}
                disabled={!selected}
                sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none', py: 1 }}
              >
                Invoices
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Card>
    </Box>
  )
}

