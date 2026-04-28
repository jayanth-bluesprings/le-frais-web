import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Paper,
  MenuItem,
  Select,
  Typography,
  useTheme,
  alpha,
  Stack,
} from '@mui/material'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchStats } from '../data/api.js'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  addDays,
  format,
  isAfter,
  isBefore,
  isSameDay,
  parseISO,
  startOfDay,
  subDays,
} from 'date-fns'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded'
import PublicRoundedIcon from '@mui/icons-material/PublicRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import DiscountRoundedIcon from '@mui/icons-material/DiscountRounded'
import LocalDiningRoundedIcon from '@mui/icons-material/LocalDiningRounded'
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded'
import TakeoutDiningRoundedIcon from '@mui/icons-material/TakeoutDiningRounded'
import DeliveryDiningRoundedIcon from '@mui/icons-material/DeliveryDiningRounded'
import CancelRoundedIcon from '@mui/icons-material/CancelRounded'
import CardGiftcardRoundedIcon from '@mui/icons-material/CardGiftcardRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import { usePosStore } from '../state/posStore.js'

function money(n) {
  const val = Number(n)
  if (isNaN(val)) return '₹ 0.00'
  return `₹ ${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function sum(bills) {
  return bills.reduce((s, b) => s + Number(b.amount || 0), 0)
}

function inRange(dateIso, from, to) {
  const d = startOfDay(parseISO(dateIso))
  const a = startOfDay(from)
  const b = startOfDay(to)
  return (isAfter(d, subDays(a, 1)) || isSameDay(d, a)) && (isBefore(d, addDays(b, 1)) || isSameDay(d, b))
}

const donutColors = ['#6366f1', '#f59e0b', '#ef4444', '#10b981', '#64748b', '#8b5cf6']

// Static dashboard data (until backend wiring)
const STATIC_TOP_ITEMS = [
  { name: 'Chicken Triple Noodles', qty: 38 },
  { name: 'Blue Curacao', qty: 26 },
  { name: 'CHICKEN FRIED MOMOS', qty: 21 },
  { name: 'Chicken Ticky', qty: 17 },
  { name: 'French Fries Plain', qty: 14 },
]

const STATIC_WEEK_PAYMENTS = [
  { mode: 'Cash', amount: 18500 },
  { mode: 'UPI', amount: 28800 },
  { mode: 'Card', amount: 12400 },
]

function buildStaticDailySeries() {
  const days = Array.from({ length: 14 }).map((_, i) => subDays(new Date(), 13 - i))
  const vals = [3200, 2200, 1900, 3400, 4400, 3900, 2700, 3300, 4100, 5200, 6000, 4800, 3600, 5200]
  return days.map((d, idx) => ({
    day: format(d, 'dd MMM'),
    key: format(d, 'yyyy-MM-dd'),
    sales: vals[idx] ?? 0,
  }))
}

function KpiCard({ title, value, hint, trend, colorTone = 'primary' }) {
  const theme = useTheme()
  const color = theme.palette[colorTone].main
  
  return (
    <Card 
      sx={{ 
        height: '100%',
        p: 0,
        overflow: 'hidden',
        position: 'relative',
        '&:before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          width: 4,
          height: '100%',
          bgcolor: color,
        }
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', mb: 0.5 }}>
              {title}
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 900 }}>
              {value}
            </Typography>
          </Box>
          <Box 
            sx={{ 
              p: 1, 
              borderRadius: 3, 
              bgcolor: alpha(color, 0.08), 
              color: color,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {trend > 0 ? <TrendingUpRoundedIcon fontSize="small" /> : <TrendingUpRoundedIcon fontSize="small" sx={{ transform: 'rotate(180deg)' }} />}
          </Box>
        </Stack>
        
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }}>
          <Chip
            label={`${trend > 0 ? '+' : ''}${trend}%`}
            size="small"
            color={trend >= 0 ? 'success' : 'error'}
            sx={{ fontWeight: 800, height: 20, fontSize: 11 }}
          />
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            {hint}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  )
}

function StatTile({ icon, title, value, tone = 'primary' }) {
  const theme = useTheme()
  const mainColor = theme.palette[tone]?.main || theme.palette.text.secondary

  return (
    <Paper
      elevation={0}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        p: 2,
        bgcolor: alpha(mainColor, 0.05),
        border: '1px solid',
        borderColor: alpha(mainColor, 0.1),
        borderRadius: 4,
        transition: 'all 0.2s',
        '&:hover': {
          bgcolor: alpha(mainColor, 0.08),
          transform: 'translateY(-2px)',
          boxShadow: `0 4px 12px -2px ${alpha(mainColor, 0.15)}`,
        },
      }}
    >
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: 3,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'background.paper',
          color: mainColor,
          boxShadow: '0 2px 8px -2px rgb(0 0 0 / 0.1)',
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block' }}>
          {title}
        </Typography>
        <Typography variant="subtitle1" sx={{ fontWeight: 900 }}>
          {value}
        </Typography>
      </Box>
    </Paper>
  )
}

function SalesAnalysis({ series, paymentSplit }) {
  const theme = useTheme()
  const total = paymentSplit.reduce((s, x) => s + x.amount, 0)

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2.5, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 900 }}>Sales Analysis</Typography>
          <Typography variant="caption" color="text.secondary">Revenue breakdown & trends</Typography>
        </Box>
        <IconButton size="small"><MoreVertRoundedIcon fontSize="small" /></IconButton>
      </Box>
      
      <Box sx={{ height: 160, width: '100%', mb: 2 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series.slice(-7)} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={theme.palette.primary.main} stopOpacity={0.3} />
                <stop offset="95%" stopColor={theme.palette.primary.main} stopOpacity={0} />
              </linearGradient>
            </defs>
            <RechartsTooltip 
              contentStyle={{ borderRadius: 12, border: 'none', boxShadow: theme.shadows[4] }}
              formatter={(v) => [money(v), 'Sales']}
            />
            <Area 
              type="monotone" 
              dataKey="sales" 
              stroke={theme.palette.primary.main} 
              strokeWidth={3} 
              fillOpacity={1} 
              fill="url(#salesGradient)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>

      <Box sx={{ px: 2.5, pb: 2.5, flex: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {paymentSplit.map((m, idx) => {
          const pct = total <= 0 ? 0 : (m.amount / total) * 100
          const color = donutColors[idx % donutColors.length]
          return (
            <Box key={m.mode}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{m.mode}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{money(m.amount)}</Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={pct}
                sx={{
                  height: 6,
                  borderRadius: 3,
                  bgcolor: alpha(color, 0.1),
                  '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: color },
                }}
              />
            </Box>
          )
        })}
      </Box>
    </Card>
  )
}

function TopItemsCard({ topItems }) {
  const donutData = topItems.map((x) => ({ name: x.name, value: x.qty }))
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2.5, pb: 0 }}>
        <Typography variant="h6" sx={{ fontWeight: 900 }}>Top Items</Typography>
        <Typography variant="caption" color="text.secondary">Most ordered dishes this period</Typography>
      </Box>
      <Box sx={{ flex: 1, width: '100%', minHeight: 250 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={donutData}
              dataKey="value"
              nameKey="name"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={5}
            >
              {donutData.map((_, idx) => (
                <Cell key={idx} fill={donutColors[idx % donutColors.length]} />
              ))}
            </Pie>
            <RechartsTooltip />
            <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ paddingTop: 10, fontSize: 11 }} />
          </PieChart>
        </ResponsiveContainer>
      </Box>
    </Card>
  )
}

function RevenueTrendCard({ series }) {
  const theme = useTheme()
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2.5, pb: 0 }}>
        <Typography variant="h6" sx={{ fontWeight: 900 }}>Revenue Trend</Typography>
        <Typography variant="caption" color="text.secondary">Daily performance over time</Typography>
      </Box>
      <Box sx={{ flex: 1, width: '100%', p: 2, minHeight: 250 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={theme.palette.primary.main} stopOpacity={0.15} />
                <stop offset="95%" stopColor={theme.palette.primary.main} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.palette.divider} />
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: theme.palette.text.secondary }} tickMargin={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
            <RechartsTooltip 
              contentStyle={{ borderRadius: 12, border: 'none', boxShadow: theme.shadows[4] }}
              formatter={(v) => [money(v), 'Revenue']}
            />
            <Area 
              type="monotone" 
              dataKey="sales" 
              stroke={theme.palette.primary.main} 
              strokeWidth={3} 
              fillOpacity={1} 
              fill="url(#trendGradient)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Card>
  )
}

export function DashboardExact() {
  const theme = useTheme()
  const bills = usePosStore((s) => s.bills)

  const { data: apiStats } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
    refetchInterval: 10000,
  })

  const [range, setRange] = useState('14d')
  const { from, to } = useMemo(() => {
    const end = new Date()
    const start = range === '7d' ? subDays(end, 6) : subDays(end, 13)
    return { from: start, to: end }
  }, [range])

  const staticSeries = useMemo(() => buildStaticDailySeries(), [])
  const staticTopItems = useMemo(() => STATIC_TOP_ITEMS, [])
  const staticPayments = useMemo(() => STATIC_WEEK_PAYMENTS, [])

  // Use backend stats predominantly
  const backendToday = apiStats?.today || {}
  const backendAllTime = apiStats?.allTime || {}

  const stats = [
    { title: 'Offline Sales', value: money(backendToday.dine_in_total || 0), icon: <StorefrontRoundedIcon fontSize="small" />, tone: 'primary' },
    { title: 'Online Sales', value: money((backendToday.delivery_total || 0) + (backendToday.pickup_total || 0)), icon: <PublicRoundedIcon fontSize="small" />, tone: 'secondary' },
    { title: 'Digital Sales', value: money(0), icon: <PaymentsRoundedIcon fontSize="small" />, tone: 'info' },
    { title: 'Dine in', value: money(backendToday.dine_in_total || 0), icon: <LocalDiningRoundedIcon fontSize="small" />, tone: 'success' },
    { title: 'Quick Bill', value: money(backendToday.quick_bill_total || 0), icon: <FlashOnRoundedIcon fontSize="small" />, tone: 'warning' },
    { title: 'PickUp', value: money(backendToday.pickup_total || 0), icon: <TakeoutDiningRoundedIcon fontSize="small" />, tone: 'primary' },
    { title: 'Delivery', value: money(backendToday.delivery_total || 0), icon: <DeliveryDiningRoundedIcon fontSize="small" />, tone: 'secondary' },
    { title: 'Cancelled Bill', value: money(0), icon: <CancelRoundedIcon fontSize="small" />, tone: 'error' },
  ]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {/* Top Section: Header & Date Range */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>Dashboard</Typography>
          <Typography variant="body2" color="text.secondary">Welcome back, Admin! Here's what's happening today.</Typography>
        </Box>
        <Paper 
          sx={{ 
            p: 0.75, 
            display: 'flex', 
            gap: 1, 
            borderRadius: 4, 
            bgcolor: alpha(theme.palette.primary.main, 0.05),
            border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`
          }}
          elevation={0}
        >
          <Button 
            size="small" 
            variant={range === '7d' ? 'contained' : 'text'}
            onClick={() => setRange('7d')}
            sx={{ borderRadius: 3, px: 2 }}
          >
            7 Days
          </Button>
          <Button 
            size="small" 
            variant={range === '14d' ? 'contained' : 'text'}
            onClick={() => setRange('14d')}
            sx={{ borderRadius: 3, px: 2 }}
          >
            14 Days
          </Button>
        </Paper>
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard title="Today's Sales" value={money(backendToday.today_total || 0)} hint="Live backend data" trend={12.5} colorTone="primary" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard title="Total Bills" value={backendToday.today_count || 0} hint="transactions" trend={4.2} colorTone="secondary" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title="Average Ticket"
            value={money(backendToday.today_count > 0 ? (backendToday.today_total / backendToday.today_count) : 0)}
            hint="per order"
            trend={-1.8}
            colorTone="success"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard title="All-Time Revenue" value={money(backendAllTime.total_amount || 0)} hint="Total sales" trend={8.3} colorTone="warning" />
        </Grid>
      </Grid>

      {/* Operational Overview */}
      <Card sx={{ mt: 1 }}>
        <Box sx={{ p: 2.5, pb: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 900 }}>Operational Overview</Typography>
          <Chip label="Real-time" size="small" color="primary" sx={{ fontWeight: 800, height: 20 }} />
        </Box>
        <CardContent>
          <Grid container spacing={2}>
            {stats.map((s) => (
              <Grid key={s.title} size={{ xs: 12, sm: 6, md: 3 }}>
                <StatTile {...s} />
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Main Charts Row */}
      <Grid container spacing={3} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 3 }}>
          <SalesAnalysis series={staticSeries} paymentSplit={staticPayments} />
        </Grid>
        <Grid size={{ xs: 12, lg: 3 }}>
          <TopItemsCard topItems={staticTopItems} />
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <RevenueTrendCard series={staticSeries} />
        </Grid>
      </Grid>
    </Box>
  )
}

