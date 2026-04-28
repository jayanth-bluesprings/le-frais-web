import {
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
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
  Grid,
} from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded'
import PrintRoundedIcon from '@mui/icons-material/PrintRounded'
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded'
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded'
import InsertDriveFileRoundedIcon from '@mui/icons-material/InsertDriveFileRounded'
import { useMemo, useState } from 'react'
import { format, isSameDay, parseISO, startOfDay } from 'date-fns'
import { usePosStore } from '../state/posStore.js'

const reportMenu = [
  { key: 'sales', label: 'Sales Report' },
  { key: 'today', label: "Today's Ledger" },
  { key: 'items', label: 'Top Moving Items' },
  { key: 'payment', label: 'Payment Distribution' },
  { key: 'order', label: 'Channel Analysis' },
  { key: 'category', label: 'Category Performance' },
  { key: 'kot', label: 'KOT Audit' },
]

function money(n) {
  return `₹ ${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
}

function within(dIso, fromIso, toIso) {
  try {
    const d = parseISO(dIso)
    const from = parseISO(fromIso)
    const to = parseISO(toIso)
    return d >= from && d <= to
  } catch {
    return true
  }
}

function SalesTable({ rows }) {
  const theme = useTheme()
  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.amount += Number(r.amount || 0)
        acc.discount += Number(r.discount || 0)
        acc.tax += Number(r.tax || 0)
        return acc
      },
      { amount: 0, discount: 0, tax: 0 },
    )
  }, [rows])

  return (
    <Box>
      <Box sx={{ overflow: 'auto', borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
        <Table size="small" sx={{ minWidth: 980 }}>
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              {[
                'Bill No',
                'Table',
                'Date & Time',
                'Gross Amount',
                'Discount',
                'Tax (GST)',
                'Payment Mode',
                'Handled By',
              ].map((h) => (
                <TableCell key={h} sx={{ color: 'text.secondary', fontWeight: 800, py: 2 }}>
                  {h.toUpperCase()}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell sx={{ fontWeight: 700 }}>#{r.billNo}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{r.tableName || 'Takeaway'}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                  {format(parseISO(r.createdAt), 'dd MMM, hh:mm a')}
                </TableCell>
                <TableCell sx={{ fontWeight: 900, color: 'primary.main' }}>{money(r.amount)}</TableCell>
                <TableCell sx={{ color: 'error.main', fontWeight: 600 }}>-{money(r.discount)}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{money(r.tax)}</TableCell>
                <TableCell>
                  <Chip 
                    label={r.paymentMode} 
                    size="small" 
                    sx={{ fontWeight: 800, fontSize: 10, height: 20, bgcolor: alpha(theme.palette.success.main, 0.1), color: 'success.main' }} 
                  />
                </TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{r.username || 'admin'}</TableCell>
              </TableRow>
            ))}

            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={8}>
                  <Box sx={{ py: 10, textAlign: 'center', opacity: 0.5 }}>
                    <AssessmentRoundedIcon sx={{ fontSize: 48, mb: 1, color: 'text.secondary' }} />
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>No Transaction Data</Typography>
                    <Typography variant="body2">Adjust your filters to see historical reports.</Typography>
                  </Box>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Box>

      {/* Summary Footer */}
      <Grid container spacing={2} sx={{ mt: 3 }}>
        {[
          { label: 'Total Revenue', value: totals.amount, color: 'primary.main' },
          { label: 'Total Discounts', value: totals.discount, color: 'error.main' },
          { label: 'Total Taxes', value: totals.tax, color: 'success.main' },
          { label: 'Net Earnings', value: totals.amount - totals.discount, color: 'text.primary' }
        ].map((stat) => (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={stat.label}>
            <Card sx={{ p: 2, borderRadius: 3, bgcolor: alpha(theme.palette.background.default, 0.5), border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase' }}>{stat.label}</Typography>
              <Typography sx={{ fontWeight: 900, fontSize: 24, color: stat.color }}>{money(stat.value)}</Typography>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  )
}

function Chip(props) {
  const { sx, label, ...other } = props
  return (
    <Box
      component="span"
      sx={{
        px: 1,
        py: 0.25,
        borderRadius: 1.5,
        display: 'inline-flex',
        alignItems: 'center',
        ...sx,
      }}
      {...other}
    >
      {label}
    </Box>
  )
}

export function ReportsExact() {
  const theme = useTheme()
  const bills = usePosStore((s) => s.bills)
  const orders = usePosStore((s) => s.orders)

  const [active, setActive] = useState('sales')

  // filter bar state
  const [from, setFrom] = useState(() => format(startOfDay(new Date()), "yyyy-MM-dd'T'00:00"))
  const [to, setTo] = useState(() => format(new Date(), "yyyy-MM-dd'T'23:59"))
  const [search, setSearch] = useState('')
  const [orderType, setOrderType] = useState('All')
  const [billStatus, setBillStatus] = useState('All')

  const salesRows = useMemo(() => {
    const base = bills.map((b) => ({
      ...b,
      discountReason: '',
      username: 'admin',
    }))

    const isTodayMode = active === 'today'
    const filtered = base
      .filter((r) => (isTodayMode ? isSameDay(parseISO(r.createdAt), new Date()) : true))
      .filter((r) => within(r.createdAt, from.replace('T', ' '), to.replace('T', ' ')))
      .filter((r) => {
        const q = search.trim().toLowerCase()
        if (!q) return true
        return (
          String(r.billNo).includes(q) ||
          (r.tableName || '').toLowerCase().includes(q) ||
          (r.paymentMode || '').toLowerCase().includes(q) ||
          (r.type || '').toLowerCase().includes(q)
        )
      })
      .filter((r) => (orderType === 'All' ? true : r.type === orderType))
      .filter((r) => (billStatus === 'All' ? true : r.status === billStatus))

    return filtered
  }, [bills, active, from, to, search, orderType, billStatus])

  const itemsTop = useMemo(() => {
    const map = new Map()
    for (const o of orders) {
      if (o.status !== 'billed') continue
      for (const l of o.lines || []) {
        map.set(l.name, (map.get(l.name) || 0) + l.qty)
      }
    }
    return Array.from(map.entries())
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 20)
  }, [orders])

  return (
    <Box sx={{ display: 'flex', gap: 3, height: 'calc(100vh - 120px)' }}>
      {/* Left report menu */}
      <Card
        sx={{
          width: 280,
          flex: '0 0 auto',
          borderRadius: 4,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <Box sx={{ p: 2.5, pb: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 900 }}>Reports Hub</Typography>
          <Typography variant="caption" color="text.secondary">Select an analytics module</Typography>
        </Box>
        <Stack spacing={0.5} sx={{ p: 1.5 }}>
          {reportMenu.map((m) => (
            <Button
              key={m.key}
              fullWidth
              variant={active === m.key ? 'contained' : 'text'}
              onClick={() => setActive(m.key)}
              sx={{
                justifyContent: 'flex-start',
                textTransform: 'none',
                borderRadius: 3,
                fontWeight: 700,
                px: 2,
                py: 1.25,
                bgcolor: active === m.key ? 'primary.main' : 'transparent',
                color: active === m.key ? 'white' : 'text.secondary',
                '&:hover': { bgcolor: active === m.key ? 'primary.dark' : alpha(theme.palette.primary.main, 0.05) }
              }}
            >
              {m.label}
            </Button>
          ))}
        </Stack>
      </Card>

      {/* Main content */}
      <Card
        sx={{
          flex: 1,
          minWidth: 0,
          borderRadius: 4,
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Top actions bar */}
        <Box sx={{ p: 2.5, bgcolor: alpha(theme.palette.background.default, 0.5) }}>
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} alignItems="center">
            <Box sx={{ display: 'flex', gap: 1, flex: 1 }}>
              <TextField
                size="small"
                type="datetime-local"
                value={from}
                label="From Date"
                InputLabelProps={{ shrink: true }}
                onChange={(e) => setFrom(e.target.value)}
                sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
              />
              <TextField
                size="small"
                type="datetime-local"
                value={to}
                label="To Date"
                InputLabelProps={{ shrink: true }}
                onChange={(e) => setTo(e.target.value)}
                sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
              />
            </Box>
            <Stack direction="row" spacing={1.5}>
              <Button variant="outlined" startIcon={<PrintRoundedIcon />} sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}>Print</Button>
              <Button variant="contained" startIcon={<FileDownloadRoundedIcon />} sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none' }}>Export Excel</Button>
            </Stack>
          </Stack>

          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} sx={{ mt: 2 }} alignItems="center">
            <TextField
              size="small"
              placeholder="Internal search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
                sx: { borderRadius: 3 }
              }}
            />
            <Select size="small" value={orderType} onChange={(e) => setOrderType(e.target.value)} sx={{ minWidth: 160, borderRadius: 3 }}>
              <MenuItem value="All">All Types</MenuItem>
              <MenuItem value="Dine In">Dine In</MenuItem>
              <MenuItem value="Pickup">Pickup</MenuItem>
              <MenuItem value="Delivery">Delivery</MenuItem>
            </Select>
            <Select size="small" value={billStatus} onChange={(e) => setBillStatus(e.target.value)} sx={{ minWidth: 160, borderRadius: 3 }}>
              <MenuItem value="All">All Status</MenuItem>
              <MenuItem value="Fulfilled">Fulfilled</MenuItem>
              <MenuItem value="Cancelled">Cancelled</MenuItem>
            </Select>
            <IconButton sx={{ borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              <FilterListRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Box>

        <Divider />

        <Box sx={{ p: 2.5, flex: 1, overflow: 'auto' }}>
          {active === 'items' ? (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                <InsertDriveFileRoundedIcon color="primary" />
                <Typography variant="h6" sx={{ fontWeight: 900 }}>Inventory Movement Analysis</Typography>
              </Box>
              <Table Container sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
                      <TableCell sx={{ fontWeight: 800, py: 2 }}>ITEM DESCRIPTION</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, py: 2 }}>TOTAL QTY SOLD</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {itemsTop.map((r) => (
                      <TableRow key={r.name} hover>
                        <TableCell sx={{ fontWeight: 700, py: 1.5 }}>{r.name}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 900, color: 'primary.main' }}>{r.qty} Units</TableCell>
                      </TableRow>
                    ))}
                    {itemsTop.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={2}>
                          <Box sx={{ py: 10, textAlign: 'center', opacity: 0.5 }}>
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>No sales activity found for the selected period.</Typography>
                          </Box>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Table>
            </Box>
          ) : (
            <SalesTable rows={salesRows} />
          )}
        </Box>
      </Card>
    </Box>
  )
}

