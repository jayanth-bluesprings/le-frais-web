import {
  Box, Button, Card, Chip, Divider, Grid, IconButton,
  InputAdornment, MenuItem, Select, Stack, Table, TableBody,
  TableCell, TableHead, TableRow, TextField, Typography,
  useTheme, alpha, LinearProgress,
} from '@mui/material'
import SearchRoundedIcon        from '@mui/icons-material/SearchRounded'
import FileDownloadRoundedIcon   from '@mui/icons-material/FileDownloadRounded'
import PrintRoundedIcon          from '@mui/icons-material/PrintRounded'
import TrendingUpRoundedIcon     from '@mui/icons-material/TrendingUpRounded'
import TodayRoundedIcon          from '@mui/icons-material/TodayRounded'
import RestaurantMenuRoundedIcon from '@mui/icons-material/RestaurantMenuRounded'
import PaymentsRoundedIcon       from '@mui/icons-material/PaymentsRounded'
import ReceiptRoundedIcon        from '@mui/icons-material/ReceiptRounded'
import CategoryRoundedIcon       from '@mui/icons-material/CategoryRounded'
import KitchenRoundedIcon        from '@mui/icons-material/KitchenRounded'
import ReceiptLongRoundedIcon    from '@mui/icons-material/ReceiptLongRounded'
import LocalOfferRoundedIcon     from '@mui/icons-material/LocalOfferRounded'
import AccessTimeRoundedIcon     from '@mui/icons-material/AccessTimeRounded'
import HourglassTopRoundedIcon   from '@mui/icons-material/HourglassTopRounded'
import BookmarkRoundedIcon       from '@mui/icons-material/BookmarkRounded'
import BarChartRoundedIcon       from '@mui/icons-material/BarChartRounded'
import AssessmentRoundedIcon     from '@mui/icons-material/AssessmentRounded'
import { useMemo, useState }     from 'react'
import { format, isSameDay, parseISO, startOfDay } from 'date-fns'
import { usePosStore }           from '../state/posStore.js'

// ─── Report Menu ──────────────────────────────────────────────────────────────

const REPORT_MENU = [
  { key: 'sales',    label: 'Sales Report',               Icon: TrendingUpRoundedIcon },
  { key: 'today',    label: "Today's Report",              Icon: TodayRoundedIcon },
  { key: 'items',    label: 'Items Report',                Icon: RestaurantMenuRoundedIcon },
  { key: 'payment',  label: 'Payment Report',              Icon: PaymentsRoundedIcon },
  { key: 'order',    label: 'Order Report',                Icon: ReceiptRoundedIcon },
  { key: 'category', label: 'Category-wise Report',        Icon: CategoryRoundedIcon },
  { key: 'kitchen',  label: 'Kitchen Dept. wise Report',   Icon: KitchenRoundedIcon },
  { key: 'kot',      label: 'KOT Report',                  Icon: ReceiptLongRoundedIcon },
  { key: 'coupon',   label: 'Coupon History',              Icon: LocalOfferRoundedIcon },
  { key: 'shift',    label: 'User Shift Report',           Icon: AccessTimeRoundedIcon },
  { key: 'due',      label: 'Due Payment Report',          Icon: HourglassTopRoundedIcon },
  { key: 'preorder', label: 'Pre-Order Report',            Icon: BookmarkRoundedIcon },
  { key: 'misc',     label: 'Misc Reports',                Icon: BarChartRoundedIcon },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function money(n) {
  return `₹ ${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
}

function withinRange(isoStr, fromStr, toStr) {
  try {
    const d = new Date(isoStr)
    return d >= new Date(fromStr) && d <= new Date(toStr)
  } catch { return true }
}

function EmptyState({ message = 'No data for the selected period.' }) {
  return (
    <Box sx={{ py: 10, textAlign: 'center' }}>
      <AssessmentRoundedIcon sx={{ fontSize: 52, color: 'text.disabled', mb: 1.5 }} />
      <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.secondary' }}>No Data</Typography>
      <Typography variant="body2" color="text.disabled">{message}</Typography>
    </Box>
  )
}

function StatCard({ label, value, sub, color = 'primary' }) {
  const theme = useTheme()
  const palette = theme.palette[color] || theme.palette.primary
  return (
    <Box sx={{
      p: 2, borderRadius: 3,
      bgcolor: alpha(palette.main, 0.06),
      border: `1px solid ${alpha(palette.main, 0.14)}`,
    }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 900, fontSize: 22, color: palette.dark || palette.main, lineHeight: 1.3 }}>
        {value}
      </Typography>
      {sub && <Typography variant="caption" color="text.disabled">{sub}</Typography>}
    </Box>
  )
}

function SectionHeading({ title, count }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
      <Typography variant="h6" sx={{ fontWeight: 900 }}>{title}</Typography>
      {count != null && (
        <Chip label={`${count} records`} size="small" sx={{ fontWeight: 700 }} />
      )}
    </Box>
  )
}

function StyledTable({ headers, rows, emptyMessage }) {
  const theme = useTheme()
  return (
    <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
      <Table size="small">
        <TableHead>
          <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
            {headers.map((h) => (
              <TableCell key={h.label} align={h.align || 'left'}
                sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {h.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={headers.length}>
                <EmptyState message={emptyMessage} />
              </TableCell>
            </TableRow>
          ) : rows}
        </TableBody>
      </Table>
    </Box>
  )
}

// ─── Individual Report Views ───────────────────────────────────────────────────

function SalesReportView({ bills }) {
  const theme = useTheme()
  const totals = useMemo(() => bills.reduce(
    (acc, b) => { acc.amount += Number(b.amount || 0); acc.discount += Number(b.discount || 0); acc.tax += Number(b.tax || 0); return acc },
    { amount: 0, discount: 0, tax: 0 }
  ), [bills])

  const headers = [
    { label: 'Bill No' }, { label: 'Table' }, { label: 'Customer' },
    { label: 'Date & Time' }, { label: 'Type' },
    { label: 'Amount', align: 'right' }, { label: 'Discount', align: 'right' },
    { label: 'Tax', align: 'right' }, { label: 'Payment Mode' }, { label: 'Staff' },
  ]

  return (
    <Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total Bills" value={bills.length} color="primary" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Revenue" value={money(totals.amount)} color="success" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Discounts" value={money(totals.discount)} color="error" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Net Earnings" value={money(totals.amount - totals.discount)} color="info" /></Grid>
      </Grid>
      <SectionHeading title="Transactions" count={bills.length} />
      <StyledTable headers={headers} emptyMessage="No bills found for the selected filters."
        rows={bills.map((b) => (
          <TableRow key={b.id} hover>
            <TableCell sx={{ fontWeight: 800, color: 'primary.main' }}>#{b.billNo}</TableCell>
            <TableCell>{b.tableName || '—'}</TableCell>
            <TableCell>{b.customerName || 'Walk-in'}</TableCell>
            <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>
              {format(parseISO(b.createdAt), 'dd MMM yyyy, hh:mm a')}
            </TableCell>
            <TableCell>
              <Chip label={b.type || 'Dine In'} size="small"
                sx={{ fontWeight: 700, fontSize: 11, height: 20,
                  bgcolor: alpha(theme.palette.info.main, 0.1), color: 'info.main' }} />
            </TableCell>
            <TableCell align="right" sx={{ fontWeight: 900 }}>{money(b.amount)}</TableCell>
            <TableCell align="right" sx={{ color: 'error.main', fontWeight: 600 }}>-{money(b.discount)}</TableCell>
            <TableCell align="right" sx={{ color: 'text.secondary' }}>{money(b.tax)}</TableCell>
            <TableCell>
              <Chip label={b.paymentMode || '—'} size="small"
                sx={{ fontWeight: 700, fontSize: 11, height: 20,
                  bgcolor: alpha(theme.palette.success.main, 0.1), color: 'success.main' }} />
            </TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Admin</TableCell>
          </TableRow>
        ))}
      />
    </Box>
  )
}

function TodayReportView({ bills }) {
  const theme = useTheme()
  const todayBills = useMemo(() =>
    bills.filter((b) => isSameDay(parseISO(b.createdAt), new Date())), [bills])

  const revenue = todayBills.reduce((s, b) => s + Number(b.amount || 0), 0)
  const avg = todayBills.length ? revenue / todayBills.length : 0

  const hourly = useMemo(() => {
    const h = Array.from({ length: 24 }, (_, i) => ({ hour: i, label: format(new Date().setHours(i, 0, 0, 0), 'hh a'), count: 0, amount: 0 }))
    todayBills.forEach((b) => { const hr = parseISO(b.createdAt).getHours(); h[hr].count++; h[hr].amount += Number(b.amount || 0) })
    return h.filter((h) => h.count > 0)
  }, [todayBills])

  const maxAmt = hourly.length > 0 ? Math.max(...hourly.map((h) => h.amount)) : 1

  return (
    <Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Today's Bills" value={todayBills.length} color="primary" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Today's Revenue" value={money(revenue)} color="success" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Avg. Ticket" value={money(avg)} color="info" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Date" value={format(new Date(), 'dd MMM yyyy')} color="warning" /></Grid>
      </Grid>

      {hourly.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <SectionHeading title="Hourly Breakdown" />
          <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
                  {['Hour', 'Orders', 'Revenue', 'Share'].map((h) => (
                    <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {hourly.map((h) => (
                  <TableRow key={h.hour} hover>
                    <TableCell sx={{ fontWeight: 700 }}>{h.label}</TableCell>
                    <TableCell>{h.count} order{h.count !== 1 ? 's' : ''}</TableCell>
                    <TableCell sx={{ fontWeight: 900, color: 'primary.main' }}>{money(h.amount)}</TableCell>
                    <TableCell sx={{ width: 180 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LinearProgress variant="determinate" value={(h.amount / maxAmt) * 100}
                          sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: alpha(theme.palette.primary.main, 0.1),
                            '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: 'primary.main' } }} />
                        <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 36, color: 'text.secondary' }}>
                          {((h.amount / (revenue || 1)) * 100).toFixed(0)}%
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Box>
      )}

      <SectionHeading title="Today's Transactions" count={todayBills.length} />
      <SalesReportView bills={todayBills} />
    </Box>
  )
}

function ItemsReportView({ orders }) {
  const theme = useTheme()
  const rows = useMemo(() => {
    const map = {}
    orders.filter((o) => o.status === 'billed').forEach((o) => {
      ;(o.lines || []).forEach((l) => {
        if (!map[l.name]) map[l.name] = { name: l.name, qty: 0, revenue: 0 }
        map[l.name].qty += l.qty
        map[l.name].revenue += (l.price || 0) * l.qty
      })
    })
    return Object.values(map).sort((a, b) => b.qty - a.qty)
  }, [orders])

  const maxQty = rows.length > 0 ? rows[0].qty : 1
  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0)

  return (
    <Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Unique Items Sold" value={rows.length} color="primary" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total Units Sold" value={rows.reduce((s, r) => s + r.qty, 0)} color="info" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Items Revenue" value={money(totalRevenue)} color="success" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Top Seller" value={rows[0]?.name || '—'} sub={rows[0] ? `${rows[0].qty} units` : ''} color="warning" /></Grid>
      </Grid>
      <SectionHeading title="Items Sold — Ranked by Quantity" count={rows.length} />
      <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              {['#', 'Item Name', 'Qty Sold', 'Revenue', 'Popularity'].map((h) => (
                <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow><TableCell colSpan={5}><EmptyState message="No sold items data. Orders will appear once bills are settled." /></TableCell></TableRow>
            ) : rows.map((r, idx) => (
              <TableRow key={r.name} hover>
                <TableCell sx={{ fontWeight: 800, color: idx < 3 ? 'warning.main' : 'text.disabled', width: 40 }}>{idx + 1}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{r.name}</TableCell>
                <TableCell sx={{ fontWeight: 900, color: 'primary.main' }}>{r.qty} units</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>{money(r.revenue)}</TableCell>
                <TableCell sx={{ width: 160 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <LinearProgress variant="determinate" value={(r.qty / maxQty) * 100}
                      sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: alpha(theme.palette.warning.main, 0.1),
                        '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: idx < 3 ? 'warning.main' : 'primary.main' } }} />
                    <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 28, color: 'text.secondary' }}>
                      {((r.qty / maxQty) * 100).toFixed(0)}%
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function PaymentReportView({ bills }) {
  const theme = useTheme()
  const rows = useMemo(() => {
    const map = {}
    bills.forEach((b) => {
      const mode = b.paymentMode || 'Unknown'
      if (!map[mode]) map[mode] = { mode, count: 0, amount: 0 }
      map[mode].count++
      map[mode].amount += Number(b.amount || 0)
    })
    return Object.values(map).sort((a, b) => b.amount - a.amount)
  }, [bills])

  const total = rows.reduce((s, r) => s + r.amount, 0)
  const modeColors = { Cash: 'success', GooglePay: 'info', UPI: 'info', Card: 'warning', PhonePe: 'secondary', Paytm: 'primary' }

  return (
    <Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Payment Modes Used" value={rows.length} color="primary" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total Collected" value={money(total)} color="success" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Top Mode" value={rows[0]?.mode || '—'} sub={rows[0] ? `${rows[0].count} transactions` : ''} color="info" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total Transactions" value={bills.length} color="warning" /></Grid>
      </Grid>
      <SectionHeading title="Payment Mode Breakdown" count={rows.length} />
      <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              {['Payment Mode', 'Transactions', 'Amount Collected', '% of Total'].map((h) => (
                <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow><TableCell colSpan={4}><EmptyState /></TableCell></TableRow>
            ) : rows.map((r) => {
              const pct = total > 0 ? (r.amount / total) * 100 : 0
              const color = modeColors[r.mode] || 'primary'
              return (
                <TableRow key={r.mode} hover>
                  <TableCell>
                    <Chip label={r.mode} size="small"
                      color={color}
                      sx={{ fontWeight: 800, fontSize: 12 }} />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>{r.count} bills</TableCell>
                  <TableCell sx={{ fontWeight: 900, color: 'primary.main' }}>{money(r.amount)}</TableCell>
                  <TableCell sx={{ width: 200 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <LinearProgress variant="determinate" value={pct}
                        sx={{ flex: 1, height: 8, borderRadius: 4, bgcolor: alpha(theme.palette[color]?.main || theme.palette.primary.main, 0.1),
                          '& .MuiLinearProgress-bar': { borderRadius: 4, bgcolor: `${color}.main` } }} />
                      <Typography variant="caption" sx={{ fontWeight: 800, minWidth: 36 }}>{pct.toFixed(1)}%</Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function OrderReportView({ bills }) {
  const theme = useTheme()
  const rows = useMemo(() => {
    const map = {}
    bills.forEach((b) => {
      const type = b.type || 'Dine In'
      if (!map[type]) map[type] = { type, count: 0, amount: 0 }
      map[type].count++
      map[type].amount += Number(b.amount || 0)
    })
    return Object.values(map).sort((a, b) => b.amount - a.amount)
  }, [bills])
  const total = rows.reduce((s, r) => s + r.amount, 0)
  const typeColor = { 'Dine In': 'primary', PickUp: 'success', Delivery: 'warning', 'Quick Bill': 'info' }

  return (
    <Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {rows.map((r) => (
          <Grid key={r.type} size={{ xs: 6, sm: 3 }}>
            <StatCard label={r.type} value={money(r.amount)} sub={`${r.count} orders`} color={typeColor[r.type] || 'primary'} />
          </Grid>
        ))}
      </Grid>
      <SectionHeading title="Order Channel Breakdown" />
      <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              {['Order Type', 'No. of Orders', 'Total Revenue', 'Avg. Order Value', 'Share'].map((h) => (
                <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? <TableRow><TableCell colSpan={5}><EmptyState /></TableCell></TableRow>
              : rows.map((r) => {
                const pct = total > 0 ? (r.amount / total) * 100 : 0
                const color = typeColor[r.type] || 'primary'
                return (
                  <TableRow key={r.type} hover>
                    <TableCell><Chip label={r.type} size="small" color={color} sx={{ fontWeight: 800 }} /></TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{r.count}</TableCell>
                    <TableCell sx={{ fontWeight: 900, color: 'primary.main' }}>{money(r.amount)}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{money(r.count > 0 ? r.amount / r.count : 0)}</TableCell>
                    <TableCell sx={{ width: 180 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LinearProgress variant="determinate" value={pct}
                          sx={{ flex: 1, height: 6, borderRadius: 3,
                            bgcolor: alpha(theme.palette[color]?.main || theme.palette.primary.main, 0.1),
                            '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: `${color}.main` } }} />
                        <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 36 }}>{pct.toFixed(1)}%</Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                )
              })}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function CategoryReportView({ orders, storeItems, categories }) {
  const theme = useTheme()
  const rows = useMemo(() => {
    const map = {}
    categories.filter((c) => c.id !== 'cat_all').forEach((c) => {
      map[c.id] = { name: c.name, qty: 0, revenue: 0, topItem: '—', topQty: 0 }
    })
    orders.filter((o) => o.status === 'billed').forEach((o) => {
      ;(o.lines || []).forEach((l) => {
        const item = storeItems.find((i) => i.name === l.name)
        if (!item) return
        const cat = map[item.categoryId]
        if (!cat) return
        cat.qty += l.qty
        cat.revenue += (l.price || 0) * l.qty
        if (l.qty > cat.topQty) { cat.topItem = l.name; cat.topQty = l.qty }
      })
    })
    return Object.values(map).sort((a, b) => b.revenue - a.revenue)
  }, [orders, storeItems, categories])

  const maxRevenue = rows.length > 0 ? rows[0].revenue : 1

  return (
    <Box>
      <SectionHeading title="Category-wise Sales Performance" count={rows.length} />
      <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              {['Category', 'Items Sold (Qty)', 'Revenue', 'Top Seller', 'Performance'].map((h) => (
                <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.every((r) => r.qty === 0) ? (
              <TableRow><TableCell colSpan={5}><EmptyState message="No sales data. Settle orders to see category-wise breakdown." /></TableCell></TableRow>
            ) : rows.filter((r) => r.qty > 0).map((r) => (
              <TableRow key={r.name} hover>
                <TableCell sx={{ fontWeight: 800 }}>{r.name}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{r.qty} units</TableCell>
                <TableCell sx={{ fontWeight: 900, color: 'success.main' }}>{money(r.revenue)}</TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{r.topItem}</TableCell>
                <TableCell sx={{ width: 180 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <LinearProgress variant="determinate" value={(r.revenue / maxRevenue) * 100}
                      sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: alpha(theme.palette.success.main, 0.1),
                        '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: 'success.main' } }} />
                    <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 36 }}>
                      {((r.revenue / (rows.reduce((s, r2) => s + r2.revenue, 0) || 1)) * 100).toFixed(0)}%
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function KitchenReportView({ orders, storeItems, categories }) {
  const theme = useTheme()
  const rows = useMemo(() => {
    const map = {}
    categories.filter((c) => c.id !== 'cat_all').forEach((c) => {
      map[c.id] = { dept: c.name, kotCount: 0, itemsCount: 0, revenue: 0 }
    })
    orders.forEach((o) => {
      ;(o.kots || []).forEach((k) => {
        ;(k.lines || []).forEach((l) => {
          const item = storeItems.find((i) => i.name === l.name)
          if (!item || !map[item.categoryId]) return
          map[item.categoryId].kotCount++
          map[item.categoryId].itemsCount += l.qty
          map[item.categoryId].revenue += (l.price || 0) * l.qty
        })
      })
    })
    return Object.values(map).filter((d) => d.itemsCount > 0).sort((a, b) => b.itemsCount - a.itemsCount)
  }, [orders, storeItems, categories])

  return (
    <Box>
      <SectionHeading title="Kitchen Department Performance" count={rows.length} />
      <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              {['Department', 'KOTs Generated', 'Items Prepared', 'Revenue'].map((h) => (
                <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow><TableCell colSpan={4}><EmptyState message="No KOT data yet. KOTs will appear here once orders are sent to kitchen." /></TableCell></TableRow>
            ) : rows.map((r) => (
              <TableRow key={r.dept} hover>
                <TableCell sx={{ fontWeight: 800 }}>{r.dept}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{r.kotCount}</TableCell>
                <TableCell sx={{ fontWeight: 900, color: 'primary.main' }}>{r.itemsCount} units</TableCell>
                <TableCell sx={{ fontWeight: 800, color: 'success.main' }}>{money(r.revenue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function KotReportView({ orders }) {
  const theme = useTheme()
  const rows = useMemo(() =>
    orders.flatMap((o) =>
      (o.kots || []).map((k) => ({
        kotNo: k.kotNo,
        orderNo: o.orderNo,
        tableName: o.tableName || 'Walk-in',
        type: o.type || 'Dine In',
        createdAt: k.createdAt,
        itemCount: (k.lines || []).reduce((s, l) => s + l.qty, 0),
        items: (k.lines || []).map((l) => `${l.name} ×${l.qty}`).join(', '),
        status: k.status || 'sent',
      }))
    ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), [orders])

  return (
    <Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total KOTs" value={rows.length} color="primary" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total Items in KOTs" value={rows.reduce((s, r) => s + r.itemCount, 0)} color="info" /></Grid>
      </Grid>
      <SectionHeading title="KOT History" count={rows.length} />
      <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              {['KOT No.', 'Order No.', 'Table', 'Type', 'Date & Time', 'Items', 'Details'].map((h) => (
                <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow><TableCell colSpan={7}><EmptyState message="No KOTs sent yet. KOTs are generated when you send orders to the kitchen." /></TableCell></TableRow>
            ) : rows.map((r, i) => (
              <TableRow key={i} hover>
                <TableCell sx={{ fontWeight: 800, color: 'primary.main' }}>KOT #{r.kotNo}</TableCell>
                <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>#{r.orderNo}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{r.tableName}</TableCell>
                <TableCell>
                  <Chip label={r.type} size="small" sx={{ fontWeight: 700, fontSize: 11, height: 20 }} />
                </TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>
                  {r.createdAt ? format(parseISO(r.createdAt), 'dd MMM, hh:mm a') : '—'}
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: 'info.main' }}>{r.itemCount} items</TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 11, maxWidth: 240 }}>
                  <Typography variant="caption" sx={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 220 }}>
                    {r.items}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function CouponReportView({ bills }) {
  const discountBills = useMemo(() => bills.filter((b) => Number(b.discount || 0) > 0), [bills])
  const totalDiscount = discountBills.reduce((s, b) => s + Number(b.discount || 0), 0)

  return (
    <Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Discounts Applied" value={discountBills.length} color="warning" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total Discount Given" value={money(totalDiscount)} color="error" /></Grid>
      </Grid>
      <SectionHeading title="Coupon & Discount History" count={discountBills.length} />
      <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {['Bill No', 'Customer', 'Order Amount', 'Discount Applied', 'Net Amount', 'Date'].map((h) => (
                <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {discountBills.length === 0 ? (
              <TableRow><TableCell colSpan={6}><EmptyState message="No discounts or coupons have been applied yet." /></TableCell></TableRow>
            ) : discountBills.map((b) => (
              <TableRow key={b.id} hover>
                <TableCell sx={{ fontWeight: 800 }}>#{b.billNo}</TableCell>
                <TableCell>{b.customerName || 'Walk-in'}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{money(Number(b.amount || 0) + Number(b.discount || 0))}</TableCell>
                <TableCell sx={{ color: 'error.main', fontWeight: 800 }}>-{money(b.discount)}</TableCell>
                <TableCell sx={{ fontWeight: 900, color: 'success.main' }}>{money(b.amount)}</TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>
                  {format(parseISO(b.createdAt), 'dd MMM yyyy, hh:mm a')}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function ShiftReportView({ bills }) {
  const theme = useTheme()
  const total = bills.reduce((s, b) => s + Number(b.amount || 0), 0)
  const modeMap = useMemo(() => {
    const m = {}
    bills.forEach((b) => { const mode = b.paymentMode || 'Unknown'; m[mode] = (m[mode] || 0) + Number(b.amount || 0) })
    return m
  }, [bills])

  return (
    <Box>
      <SectionHeading title="User Shift Report" />
      <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden', mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              {['Staff Name', 'Role', 'Total Bills', 'Revenue Collected', 'Cash', 'Digital', 'Card'].map((h) => (
                <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow hover>
              <TableCell sx={{ fontWeight: 800 }}>Admin</TableCell>
              <TableCell><Chip label="Manager" size="small" color="primary" sx={{ fontWeight: 700 }} /></TableCell>
              <TableCell sx={{ fontWeight: 700 }}>{bills.length}</TableCell>
              <TableCell sx={{ fontWeight: 900, color: 'success.main' }}>{money(total)}</TableCell>
              <TableCell>{money(modeMap['Cash'] || 0)}</TableCell>
              <TableCell>{money((modeMap['GooglePay'] || 0) + (modeMap['UPI'] || 0) + (modeMap['PhonePe'] || 0))}</TableCell>
              <TableCell>{money(modeMap['Card'] || 0)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function DuePaymentReportView({ orders }) {
  const theme = useTheme()
  const rows = useMemo(() =>
    orders
      .filter((o) => o.status === 'running' && (o.lines || []).length > 0)
      .map((o) => ({
        ...o,
        total: (o.lines || []).reduce((s, l) => s + (l.price || 0) * l.qty, 0),
        elapsed: Math.floor((Date.now() - new Date(o.createdAt).getTime()) / 60000),
      }))
      .sort((a, b) => b.elapsed - a.elapsed), [orders])

  const totalDue = rows.reduce((s, r) => s + r.total, 0)

  return (
    <Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Open Tables" value={rows.length} color="warning" /></Grid>
        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total Due Amount" value={money(totalDue)} color="error" /></Grid>
      </Grid>
      <SectionHeading title="Unsettled / Due Payments" count={rows.length} />
      <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.warning.main, 0.05) }}>
              {['Order No.', 'Table', 'Customer', 'Order Type', 'Items', 'Amount Due', 'Time Open'].map((h) => (
                <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow><TableCell colSpan={7}><EmptyState message="No pending payments. All tables are settled." /></TableCell></TableRow>
            ) : rows.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell sx={{ fontWeight: 800, color: 'primary.main' }}>#{r.orderNo}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{r.tableName || '—'}</TableCell>
                <TableCell>{r.customer?.name || 'Walk-in'}</TableCell>
                <TableCell><Chip label={r.type || 'Dine In'} size="small" sx={{ fontWeight: 700 }} /></TableCell>
                <TableCell>{(r.lines || []).length} items</TableCell>
                <TableCell sx={{ fontWeight: 900, color: 'error.main' }}>{money(r.total)}</TableCell>
                <TableCell>
                  <Chip
                    label={r.elapsed < 60 ? `${r.elapsed}m` : `${Math.floor(r.elapsed / 60)}h ${r.elapsed % 60}m`}
                    size="small"
                    color={r.elapsed > 90 ? 'error' : r.elapsed > 60 ? 'warning' : 'default'}
                    sx={{ fontWeight: 800 }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function PreOrderReportView() {
  return (
    <Box>
      <SectionHeading title="Pre-Order Report" />
      <EmptyState message="Pre-order functionality is not yet enabled. Pre-orders placed by customers will appear here once the feature is activated." />
    </Box>
  )
}

function MiscReportView({ bills, orders }) {
  const theme = useTheme()
  const totalBills = bills.length
  const totalRevenue = bills.reduce((s, b) => s + Number(b.amount || 0), 0)
  const totalDiscount = bills.reduce((s, b) => s + Number(b.discount || 0), 0)
  const cancelledOrders = orders.filter((o) => o.status === 'cancelled').length
  const avgTicket = totalBills > 0 ? totalRevenue / totalBills : 0

  const hourly = useMemo(() => {
    const h = Array.from({ length: 24 }, (_, i) => ({ hour: i, label: `${i}:00`, count: 0 }))
    bills.forEach((b) => { const hr = parseISO(b.createdAt).getHours(); h[hr].count++ })
    return h.filter((h) => h.count > 0).sort((a, b) => b.count - a.count).slice(0, 5)
  }, [bills])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <SectionHeading title="Business Summary" />
        <Grid container spacing={2}>
          <Grid size={{ xs: 6, sm: 4 }}><StatCard label="Total Bills (All Time)" value={totalBills} color="primary" /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><StatCard label="Total Revenue (All Time)" value={money(totalRevenue)} color="success" /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><StatCard label="Average Ticket Size" value={money(avgTicket)} color="info" /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><StatCard label="Total Discounts Given" value={money(totalDiscount)} color="error" /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><StatCard label="Cancelled Orders" value={cancelledOrders} color="warning" /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><StatCard label="Discount Rate" value={totalRevenue > 0 ? `${((totalDiscount / (totalRevenue + totalDiscount)) * 100).toFixed(1)}%` : '0%'} color="secondary" /></Grid>
        </Grid>
      </Box>

      {hourly.length > 0 && (
        <Box>
          <SectionHeading title="Peak Hours (Top 5)" />
          <Box sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
                  {['Hour', 'Order Count', 'Relative Traffic'].map((h) => (
                    <TableCell key={h} sx={{ fontWeight: 800, py: 1.75, color: 'text.secondary', fontSize: 11, textTransform: 'uppercase' }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {hourly.map((h) => (
                  <TableRow key={h.hour} hover>
                    <TableCell sx={{ fontWeight: 800 }}>{h.label}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{h.count} orders</TableCell>
                    <TableCell sx={{ width: 200 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LinearProgress variant="determinate" value={(h.count / hourly[0].count) * 100}
                          sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: alpha(theme.palette.warning.main, 0.1),
                            '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: 'warning.main' } }} />
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Box>
      )}
    </Box>
  )
}

// ─── Main ReportsExact Component ─────────────────────────────────────────────

export function ReportsExact() {
  const theme = useTheme()
  const bills      = usePosStore((s) => s.bills)
  const orders     = usePosStore((s) => s.orders)
  const storeItems = usePosStore((s) => s.items)
  const categories = usePosStore((s) => s.categories)

  const [active, setActive] = useState('sales')
  const [from, setFrom]     = useState(() => new Date(new Date().setHours(0, 0, 0, 0)).toISOString().slice(0, 16))
  const [to, setTo]         = useState(() => new Date(new Date().setHours(23, 59, 59, 0)).toISOString().slice(0, 16))
  const [search, setSearch] = useState('')
  const [orderType, setOrderType]   = useState('All')
  const [billStatus, setBillStatus] = useState('All')

  const filteredBills = useMemo(() =>
    bills
      .filter((b) => withinRange(b.createdAt, from, to))
      .filter((b) => !search.trim() || String(b.billNo).includes(search) || (b.tableName || '').toLowerCase().includes(search.toLowerCase()) || (b.paymentMode || '').toLowerCase().includes(search.toLowerCase()))
      .filter((b) => orderType === 'All' || b.type === orderType)
      .filter((b) => billStatus === 'All' || b.status === billStatus),
    [bills, from, to, search, orderType, billStatus]
  )

  const activeReport = REPORT_MENU.find((r) => r.key === active)

  // Reports that show date range filters
  const showFilters = !['preorder', 'misc'].includes(active)
  const showSearch  = ['sales', 'today', 'kot'].includes(active)
  const showTypeFilter = ['sales', 'today', 'order'].includes(active)

  function renderContent() {
    switch (active) {
      case 'sales':    return <SalesReportView    bills={filteredBills} />
      case 'today':    return <TodayReportView    bills={bills} />
      case 'items':    return <ItemsReportView    orders={orders} />
      case 'payment':  return <PaymentReportView  bills={filteredBills} />
      case 'order':    return <OrderReportView    bills={filteredBills} />
      case 'category': return <CategoryReportView orders={orders} storeItems={storeItems} categories={categories} />
      case 'kitchen':  return <KitchenReportView  orders={orders} storeItems={storeItems} categories={categories} />
      case 'kot':      return <KotReportView      orders={orders} />
      case 'coupon':   return <CouponReportView   bills={filteredBills} />
      case 'shift':    return <ShiftReportView    bills={filteredBills} />
      case 'due':      return <DuePaymentReportView orders={orders} />
      case 'preorder': return <PreOrderReportView />
      case 'misc':     return <MiscReportView     bills={bills} orders={orders} />
      default:         return <SalesReportView    bills={filteredBills} />
    }
  }

  return (
    <Box sx={{ display: 'flex', gap: 2.5, height: 'calc(100vh - 124px)' }}>

      {/* ── Left report menu ── */}
      <Card elevation={0} sx={{
        width: 252, flexShrink: 0, borderRadius: 4, border: '1px solid', borderColor: 'divider',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
          <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>Reports Hub</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            Select an analytics module
          </Typography>
        </Box>
        <Divider />
        <Box sx={{ flex: 1, overflowY: 'auto', p: 1 }}>
          {REPORT_MENU.map((m) => {
            const isActive = active === m.key
            return (
              <Box
                key={m.key}
                onClick={() => setActive(m.key)}
                sx={{
                  display: 'flex', alignItems: 'center', gap: 1.5,
                  px: 1.75, py: 1.1,
                  borderRadius: 2.5, mb: 0.5,
                  cursor: 'pointer',
                  bgcolor: isActive ? 'primary.main' : 'transparent',
                  color: isActive ? 'white' : 'text.secondary',
                  fontWeight: isActive ? 800 : 600,
                  fontSize: 13,
                  borderLeft: isActive ? `3px solid ${alpha(theme.palette.primary.light, 0.6)}` : '3px solid transparent',
                  transition: 'all 0.15s',
                  '&:hover': {
                    bgcolor: isActive ? 'primary.dark' : alpha(theme.palette.primary.main, 0.06),
                    color: isActive ? 'white' : 'text.primary',
                  },
                }}
              >
                <m.Icon sx={{ fontSize: 17, flexShrink: 0, opacity: isActive ? 1 : 0.7 }} />
                <Typography sx={{ fontWeight: 'inherit', fontSize: 'inherit', lineHeight: 1.3 }}>
                  {m.label}
                </Typography>
              </Box>
            )
          })}
        </Box>
      </Card>

      {/* ── Main content ── */}
      <Card elevation={0} sx={{
        flex: 1, minWidth: 0, borderRadius: 4, border: '1px solid', borderColor: 'divider',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        {/* Header */}
        <Box sx={{ px: 3, pt: 2.5, pb: 2, bgcolor: alpha(theme.palette.background.default, 0.5) }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              {activeReport && <activeReport.Icon sx={{ color: 'primary.main', fontSize: 22 }} />}
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1.2 }}>{activeReport?.label}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  {active === 'today' ? format(new Date(), 'EEEE, dd MMMM yyyy') : `${format(new Date(from), 'dd MMM')} — ${format(new Date(to), 'dd MMM yyyy')}`}
                </Typography>
              </Box>
            </Box>
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" size="small" startIcon={<PrintRoundedIcon />}
                sx={{ borderRadius: 2.5, fontWeight: 700, textTransform: 'none' }}>
                Print
              </Button>
              <Button variant="contained" size="small" startIcon={<FileDownloadRoundedIcon />}
                sx={{ borderRadius: 2.5, fontWeight: 800, textTransform: 'none' }}>
                Export Excel
              </Button>
            </Stack>
          </Box>

          {/* Filter bar */}
          {showFilters && active !== 'today' && active !== 'due' && (
            <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} alignItems="center">
              <TextField size="small" type="datetime-local" value={from} label="From" InputLabelProps={{ shrink: true }}
                onChange={(e) => setFrom(e.target.value)}
                sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }} />
              <TextField size="small" type="datetime-local" value={to} label="To" InputLabelProps={{ shrink: true }}
                onChange={(e) => setTo(e.target.value)}
                sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }} />
              {showSearch && (
                <TextField size="small" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)}
                  sx={{ flex: 1.5, '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                  InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" color="action" /></InputAdornment> }} />
              )}
              {showTypeFilter && (
                <Select size="small" value={orderType} onChange={(e) => setOrderType(e.target.value)}
                  sx={{ minWidth: 140, borderRadius: 2.5 }}>
                  <MenuItem value="All">All Types</MenuItem>
                  <MenuItem value="Dine In">Dine In</MenuItem>
                  <MenuItem value="PickUp">PickUp</MenuItem>
                  <MenuItem value="Delivery">Delivery</MenuItem>
                  <MenuItem value="Quick Bill">Quick Bill</MenuItem>
                </Select>
              )}
              {['sales', 'today'].includes(active) && (
                <Select size="small" value={billStatus} onChange={(e) => setBillStatus(e.target.value)}
                  sx={{ minWidth: 140, borderRadius: 2.5 }}>
                  <MenuItem value="All">All Status</MenuItem>
                  <MenuItem value="Fulfilled">Fulfilled</MenuItem>
                  <MenuItem value="Cancelled">Cancelled</MenuItem>
                </Select>
              )}
            </Stack>
          )}
        </Box>

        <Divider />

        {/* Report Content */}
        <Box sx={{ flex: 1, overflow: 'auto', p: 3 }}>
          {renderContent()}
        </Box>
      </Card>
    </Box>
  )
}
