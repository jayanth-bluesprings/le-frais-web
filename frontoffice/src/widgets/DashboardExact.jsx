import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Paper,
  Popover,
  Stack,
  Tooltip,
  Typography,
  useTheme,
  alpha,
} from '@mui/material'
import { useState, useMemo } from 'react'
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
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  format,
  isValid,
  parseISO,
  startOfMonth,
  subDays,
} from 'date-fns'
import TrendingUpRoundedIcon    from '@mui/icons-material/TrendingUpRounded'
import TrendingDownRoundedIcon  from '@mui/icons-material/TrendingDownRounded'
import StorefrontRoundedIcon    from '@mui/icons-material/StorefrontRounded'
import PublicRoundedIcon        from '@mui/icons-material/PublicRounded'
import PaymentsRoundedIcon      from '@mui/icons-material/PaymentsRounded'
import LocalDiningRoundedIcon   from '@mui/icons-material/LocalDiningRounded'
import FlashOnRoundedIcon       from '@mui/icons-material/FlashOnRounded'
import TakeoutDiningRoundedIcon from '@mui/icons-material/TakeoutDiningRounded'
import DeliveryDiningRoundedIcon from '@mui/icons-material/DeliveryDiningRounded'
import CancelRoundedIcon        from '@mui/icons-material/CancelRounded'
import MoreVertRoundedIcon      from '@mui/icons-material/MoreVertRounded'
import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded'
import AccessTimeRoundedIcon    from '@mui/icons-material/AccessTimeRounded'
import { usePosStore } from '../state/posStore.js'

// ─────────────────────────────────────────────────────────────────────────────
// Utilities
// ─────────────────────────────────────────────────────────────────────────────

function money(n) {
  const val = Number(n)
  if (isNaN(val)) return '₹ 0'
  return `₹ ${val.toLocaleString('en-IN')}`
}

const donutColors = ['#6366f1', '#f59e0b', '#ef4444', '#10b981', '#64748b', '#8b5cf6']

// ─────────────────────────────────────────────────────────────────────────────
// DateFilter Component
// ─────────────────────────────────────────────────────────────────────────────

function DateFilter({ period, customDate, onChange, isLoading, periodLabel, dateRange }) {
  const theme = useTheme()
  const [anchor, setAnchor] = useState(null)
  const open = Boolean(anchor)

  const quickOpts = [
    { key: 'today', label: 'Today' },
    { key: 'week',  label: 'This Week' },
    { key: 'month', label: 'This Month' },
  ]

  const handleDateChange = (e) => {
    const val = e.target.value
    if (val) {
      onChange('custom', val)
      setAnchor(null)
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' }, gap: 1.5 }}>
      {/* Quick preset buttons */}
      <Paper
        elevation={0}
        sx={{
          display: 'flex',
          gap: 0.5,
          p: 0.5,
          borderRadius: 4,
          bgcolor: alpha(theme.palette.primary.main, 0.04),
          border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
        }}
      >
        {quickOpts.map(({ key, label }) => {
          const active = period === key
          return (
            <Button
              key={key}
              size="small"
              variant={active ? 'contained' : 'text'}
              disableElevation
              onClick={() => onChange(key, null)}
              sx={{
                borderRadius: 3,
                px: 2,
                py: 0.75,
                fontSize: 13,
                fontWeight: 700,
                minWidth: 0,
                textTransform: 'none',
                transition: 'all 0.2s',
              }}
            >
              {label}
            </Button>
          )
        })}
      </Paper>

      {/* Specific date picker */}
      <Tooltip title="Pick a specific date" placement="bottom">
        <Button
          size="small"
          variant={period === 'custom' ? 'contained' : 'outlined'}
          disableElevation
          startIcon={<CalendarTodayRoundedIcon sx={{ fontSize: '14px !important' }} />}
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{
            borderRadius: 3,
            px: 2,
            py: 0.75,
            fontSize: 13,
            fontWeight: 700,
            textTransform: 'none',
            borderColor: period === 'custom' ? 'primary.main' : alpha(theme.palette.primary.main, 0.2),
            '&:hover': { borderColor: 'primary.main' },
          }}
        >
          {period === 'custom'
            ? (() => { try { return format(parseISO(customDate), 'dd MMM yyyy') } catch { return 'Pick Date' } })()
            : 'Pick Date'}
        </Button>
      </Tooltip>

      {/* Date picker Popover */}
      <Popover
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              p: 2.5,
              borderRadius: 4,
              minWidth: 260,
              boxShadow: theme.shadows[8],
            },
          },
        }}
      >
        <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1.2, color: 'text.secondary', display: 'block', mb: 1.5 }}>
          Select a Specific Date
        </Typography>

        <Box
          component="input"
          type="date"
          defaultValue={customDate}
          max={format(new Date(), 'yyyy-MM-dd')}
          onChange={handleDateChange}
          sx={{
            width: '100%',
            padding: '10px 14px',
            border: `1.5px solid`,
            borderColor: 'divider',
            borderRadius: 2.5,
            fontSize: 14,
            fontWeight: 600,
            outline: 'none',
            fontFamily: theme.typography.fontFamily,
            color: 'text.primary',
            bgcolor: 'background.paper',
            cursor: 'pointer',
            boxSizing: 'border-box',
            transition: 'border-color 0.2s, box-shadow 0.2s',
            '&:focus': {
              borderColor: 'primary.main',
              boxShadow: `0 0 0 3px ${alpha(theme.palette.primary.main, 0.15)}`,
            },
            '&::-webkit-calendar-picker-indicator': {
              cursor: 'pointer',
              opacity: 0.6,
              filter: theme.palette.mode === 'dark' ? 'invert(1)' : 'none',
            },
          }}
        />

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1.5 }}>
          <Button
            size="small"
            onClick={() => setAnchor(null)}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
          >
            Cancel
          </Button>
        </Box>
      </Popover>

      {/* Loading indicator */}
      {isLoading && (
        <CircularProgress size={16} thickness={5} sx={{ color: 'primary.main' }} />
      )}

      {/* Active range label */}
      {dateRange && (
        <Chip
          icon={<AccessTimeRoundedIcon sx={{ fontSize: '12px !important' }} />}
          label={dateRange}
          size="small"
          variant="outlined"
          sx={{
            fontWeight: 700,
            fontSize: 11,
            borderRadius: 2,
            borderColor: alpha(theme.palette.primary.main, 0.2),
            color: 'text.secondary',
            height: 26,
          }}
        />
      )}
    </Box>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// KpiCard
// ─────────────────────────────────────────────────────────────────────────────

function KpiCard({ title, value, hint, trend, colorTone = 'primary', loading = false }) {
  const theme = useTheme()
  const color = theme.palette[colorTone]?.main ?? theme.palette.primary.main
  const isUp  = trend >= 0

  return (
    <Card
      sx={{
        height: '100%',
        p: 0,
        overflow: 'hidden',
        position: 'relative',
        transition: 'box-shadow 0.2s, transform 0.2s',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: theme.shadows[6] },
        '&:before': {
          content: '""',
          position: 'absolute',
          top: 0, left: 0,
          width: 4, height: '100%',
          bgcolor: color,
        },
      }}
    >
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', mb: 0.5, fontSize: 12, letterSpacing: 0.3 }}>
              {title}
            </Typography>
            {loading ? (
              <Box sx={{ pt: 0.5 }}>
                <LinearProgress sx={{ borderRadius: 1, height: 6 }} />
              </Box>
            ) : (
              <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1.1 }}>
                {value}
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              p: 1.25,
              borderRadius: 3,
              bgcolor: alpha(color, 0.08),
              color: color,
              display: 'flex',
              alignItems: 'center',
              flexShrink: 0,
              ml: 1,
            }}
          >
            {isUp
              ? <TrendingUpRoundedIcon fontSize="small" />
              : <TrendingDownRoundedIcon fontSize="small" />}
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }}>
          <Chip
            label={trend != null ? `${isUp ? '+' : ''}${trend}%` : '—'}
            size="small"
            color={trend == null ? 'default' : isUp ? 'success' : 'error'}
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

// ─────────────────────────────────────────────────────────────────────────────
// StatTile
// ─────────────────────────────────────────────────────────────────────────────

function StatTile({ icon, title, value, tone = 'primary' }) {
  const theme = useTheme()
  const mainColor = theme.palette[tone]?.main ?? theme.palette.text.secondary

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
          width: 44, height: 44,
          borderRadius: 3,
          display: 'grid', placeItems: 'center',
          bgcolor: 'background.paper',
          color: mainColor,
          boxShadow: '0 2px 8px -2px rgb(0 0 0 / 0.1)',
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', lineHeight: 1.2 }}>
          {title}
        </Typography>
        <Typography variant="subtitle1" sx={{ fontWeight: 900 }}>
          {value}
        </Typography>
      </Box>
    </Paper>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SalesAnalysis
// ─────────────────────────────────────────────────────────────────────────────

function SalesAnalysis({ series, paymentSplit }) {
  const theme = useTheme()
  const total = paymentSplit.reduce((s, x) => s + x.amount, 0)
  const chartData = series.slice(-7)

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2.5, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 900 }}>Sales Analysis</Typography>
          <Typography variant="caption" color="text.secondary">Revenue breakdown & trends</Typography>
        </Box>
        <IconButton size="small"><MoreVertRoundedIcon fontSize="small" /></IconButton>
      </Box>

      <Box sx={{ height: 160, width: '100%', mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {chartData.length === 0 ? (
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            No trend data yet
          </Typography>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={theme.palette.primary.main} stopOpacity={0.3} />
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
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Box>

      <Box sx={{ px: 2.5, pb: 2.5, flex: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {paymentSplit.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
            No payment data for this period
          </Typography>
        ) : paymentSplit.map((m, idx) => {
          const pct = total <= 0 ? 0 : (m.amount / total) * 100
          const color = donutColors[idx % donutColors.length]
          return (
            <Box key={m.mode}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{m.mode}</Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>{pct.toFixed(0)}%</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 800 }}>{money(m.amount)}</Typography>
                </Stack>
              </Box>
              <LinearProgress
                variant="determinate"
                value={pct}
                sx={{
                  height: 6, borderRadius: 3,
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

// ─────────────────────────────────────────────────────────────────────────────
// TopItemsCard
// ─────────────────────────────────────────────────────────────────────────────

function TopItemsCard({ topItems, loading }) {
  const donutData = topItems.map((x) => ({ name: x.name, value: x.qty ?? x.quantity ?? 0 }))

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2.5, pb: 0 }}>
        <Typography variant="h6" sx={{ fontWeight: 900 }}>Top Items</Typography>
        <Typography variant="caption" color="text.secondary">Most ordered dishes this period</Typography>
      </Box>
      <Box sx={{ flex: 1, width: '100%', minHeight: 250, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {loading ? (
          <CircularProgress size={32} />
        ) : donutData.length === 0 ? (
          <Box sx={{ textAlign: 'center', opacity: 0.45, px: 3 }}>
            <LocalDiningRoundedIcon sx={{ fontSize: 40, mb: 1 }} />
            <Typography variant="body2" sx={{ fontWeight: 700 }}>No orders yet</Typography>
            <Typography variant="caption">Sales data will appear here</Typography>
          </Box>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={donutData}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={88}
                paddingAngle={4}
              >
                {donutData.map((_, idx) => (
                  <Cell key={idx} fill={donutColors[idx % donutColors.length]} stroke="none" />
                ))}
              </Pie>
              <RechartsTooltip formatter={(v, n) => [`${v} orders`, n]} />
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                align="center"
                wrapperStyle={{ paddingTop: 10, fontSize: 11 }}
                formatter={(v) => v.length > 14 ? v.slice(0, 14) + '…' : v}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </Box>
    </Card>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// RevenueTrendCard
// ─────────────────────────────────────────────────────────────────────────────

function RevenueTrendCard({ series, isSingleDay, loading }) {
  const theme = useTheme()

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2.5, pb: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 900 }}>Revenue Trend</Typography>
          <Typography variant="caption" color="text.secondary">
            {isSingleDay ? 'Hourly performance today' : 'Daily performance over period'}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ flex: 1, width: '100%', p: 2, minHeight: 250, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {loading ? (
          <CircularProgress size={32} />
        ) : series.length === 0 ? (
          <Box sx={{ textAlign: 'center', opacity: 0.45 }}>
            <TrendingUpRoundedIcon sx={{ fontSize: 40, mb: 1 }} />
            <Typography variant="body2" sx={{ fontWeight: 700 }}>No revenue data yet</Typography>
            <Typography variant="caption">Data will appear as orders come in</Typography>
          </Box>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={theme.palette.primary.main} stopOpacity={0.15} />
                  <stop offset="95%" stopColor={theme.palette.primary.main} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.palette.divider} />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: theme.palette.text.secondary }}
                tickMargin={10}
                interval="preserveStartEnd"
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: theme.palette.text.secondary }}
                tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
              />
              <RechartsTooltip
                contentStyle={{ borderRadius: 12, border: 'none', boxShadow: theme.shadows[4] }}
                formatter={(v) => [money(v), 'Revenue']}
              />
              <Area
                type="monotone"
                dataKey="sales"
                stroke={theme.palette.primary.main}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#trendGradient)"
                dot={series.length <= 10}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Box>
    </Card>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Dashboard
// ─────────────────────────────────────────────────────────────────────────────

export function DashboardExact() {
  const theme = useTheme()

  // ── Filter state ──────────────────────────────────────────────────────────
  const [period, setPeriod]         = useState('today')
  const [customDate, setCustomDate] = useState(format(new Date(), 'yyyy-MM-dd'))

  const handleFilterChange = (newPeriod, newDate) => {
    setPeriod(newPeriod)
    if (newDate) setCustomDate(newDate)
  }

  // ── Derive API params from filter ─────────────────────────────────────────
  const { apiParams, isSingleDay, dateRange, periodTitle } = useMemo(() => {
    const today = new Date()
    switch (period) {
      case 'week': {
        const start = subDays(today, 6)
        return {
          apiParams:   { period: 'week' },
          isSingleDay: false,
          dateRange:   `${format(start, 'dd MMM')} – ${format(today, 'dd MMM yyyy')}`,
          periodTitle: "Week's",
        }
      }
      case 'month': {
        const start = startOfMonth(today)
        return {
          apiParams:   { period: 'month' },
          isSingleDay: false,
          dateRange:   `${format(start, 'dd MMM')} – ${format(today, 'dd MMM yyyy')}`,
          periodTitle: "Month's",
        }
      }
      case 'custom': {
        let label = customDate
        try { label = format(parseISO(customDate), 'dd MMM yyyy') } catch {}
        return {
          apiParams:   { startDate: customDate, endDate: customDate },
          isSingleDay: true,
          dateRange:   label,
          periodTitle: label,
        }
      }
      default: { // today
        return {
          apiParams:   { period: 'today' },
          isSingleDay: true,
          dateRange:   format(today, 'EEEE, dd MMM yyyy'),
          periodTitle: "Today's",
        }
      }
    }
  }, [period, customDate])

  // ── Data fetch ────────────────────────────────────────────────────────────
  const { data: apiStats, isLoading, isFetching } = useQuery({
    queryKey:       ['stats', apiParams],
    queryFn:        () => fetchStats(apiParams),
    refetchInterval: period === 'today' ? 10000 : false,
    staleTime:       period === 'today' ? 5000  : 60000,
  })

  // ── Derived data ──────────────────────────────────────────────────────────
  const backendToday  = apiStats?.today   ?? {}
  const backendAllTime = apiStats?.allTime ?? {}
  const backendMeta   = apiStats?.meta    ?? {}

  // Trend series: map backend data → chart format
  const trendSeries = useMemo(() => {
    const raw = apiStats?.trend ?? []
    return raw.map((r) => {
      let label = '—'
      try {
        const d = new Date(r.period)
        if (isValid(d)) {
          label = isSingleDay ? format(d, 'HH:mm') : format(d, 'dd MMM')
        }
      } catch {}
      return { day: label, sales: r.sales ?? 0, orders: r.orders ?? 0 }
    })
  }, [apiStats?.trend, isSingleDay])

  // Top items by quantity sold this period
  const topItems = useMemo(() => apiStats?.topItems ?? [], [apiStats?.topItems])

  // Payment split
  const paymentSplit = useMemo(() => {
    const raw = apiStats?.payments ?? []
    if (!raw.length) return []
    return raw.map((p) => ({ mode: p.mode, amount: p.amount ?? 0 }))
  }, [apiStats?.payments])

  // KPI stats
  const salesTrend = backendMeta.salesTrend ?? 0
  const countTrend = backendMeta.countTrend ?? 0

  const statsOps = [
    { title: 'Offline Sales',   value: money(backendToday.dine_in_total ?? 0),  icon: <StorefrontRoundedIcon fontSize="small" />,    tone: 'primary' },
    { title: 'Online Sales',    value: money((backendToday.delivery_total ?? 0) + (backendToday.pickup_total ?? 0)), icon: <PublicRoundedIcon fontSize="small" />,     tone: 'secondary' },
    { title: 'Digital Payments', value: money(0),                                icon: <PaymentsRoundedIcon fontSize="small" />,      tone: 'info' },
    { title: 'Dine In',         value: money(backendToday.dine_in_total ?? 0),   icon: <LocalDiningRoundedIcon fontSize="small" />,   tone: 'success' },
    { title: 'Quick Bill',      value: money(backendToday.quick_bill_total ?? 0), icon: <FlashOnRoundedIcon fontSize="small" />,      tone: 'warning' },
    { title: 'Pickup',          value: money(backendToday.pickup_total ?? 0),     icon: <TakeoutDiningRoundedIcon fontSize="small" />, tone: 'primary' },
    { title: 'Delivery',        value: money(backendToday.delivery_total ?? 0),   icon: <DeliveryDiningRoundedIcon fontSize="small" />, tone: 'secondary' },
    { title: 'Cancelled',       value: money(backendToday.cancelled_total ?? 0),  icon: <CancelRoundedIcon fontSize="small" />,       tone: 'error' },
  ]

  const avgTicket = backendToday.today_count > 0
    ? Math.round(backendToday.today_total / backendToday.today_count)
    : (backendToday.avg_ticket ?? 0)

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', md: 'flex-end' },
          flexDirection: { xs: 'column', md: 'row' },
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>
            Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Showing data for{' '}
            <Box component="span" sx={{ fontWeight: 700, color: 'primary.main' }}>
              {dateRange}
            </Box>
          </Typography>
        </Box>

        <DateFilter
          period={period}
          customDate={customDate}
          onChange={handleFilterChange}
          isLoading={isFetching && !isLoading}
          dateRange={null}
        />
      </Box>

      {/* ── KPI Cards ─────────────────────────────────────────────────────── */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title={`${periodTitle} Sales`}
            value={money(backendToday.today_total ?? 0)}
            hint={`vs previous ${period === 'today' ? 'day' : period}`}
            trend={salesTrend}
            colorTone="primary"
            loading={isLoading}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title={`${periodTitle} Bills`}
            value={backendToday.today_count ?? 0}
            hint="transactions"
            trend={countTrend}
            colorTone="secondary"
            loading={isLoading}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title="Avg. Ticket Size"
            value={money(avgTicket)}
            hint="per order"
            trend={null}
            colorTone="success"
            loading={isLoading}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title="All-Time Revenue"
            value={money(backendAllTime.total_amount ?? 0)}
            hint="completed orders"
            trend={8}
            colorTone="warning"
            loading={isLoading}
          />
        </Grid>
      </Grid>

      {/* ── Operational Overview ───────────────────────────────────────────── */}
      <Card sx={{ mt: 1 }}>
        <Box sx={{ p: 2.5, pb: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>Operational Overview</Typography>
            <Typography variant="caption" color="text.secondary">Breakdown by order type & channel</Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip
              label={period === 'today' ? 'Live' : periodTitle.replace("'s", '')}
              size="small"
              color={period === 'today' ? 'primary' : 'default'}
              variant={period === 'today' ? 'filled' : 'outlined'}
              sx={{ fontWeight: 800, height: 22, fontSize: 11 }}
            />
            {backendToday.cancelled_count > 0 && (
              <Chip
                label={`${backendToday.cancelled_count} cancelled`}
                size="small"
                color="error"
                variant="outlined"
                sx={{ fontWeight: 700, height: 22, fontSize: 11 }}
              />
            )}
          </Stack>
        </Box>
        <CardContent>
          <Grid container spacing={2}>
            {statsOps.map((s) => (
              <Grid key={s.title} size={{ xs: 12, sm: 6, md: 3 }}>
                <StatTile {...s} />
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* ── Charts Row ────────────────────────────────────────────────────── */}
      <Grid container spacing={3} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 3 }}>
          <SalesAnalysis series={trendSeries} paymentSplit={paymentSplit} />
        </Grid>
        <Grid size={{ xs: 12, lg: 3 }}>
          <TopItemsCard topItems={topItems} loading={isLoading} />
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <RevenueTrendCard series={trendSeries} isSingleDay={isSingleDay} loading={isLoading} />
        </Grid>
      </Grid>

    </Box>
  )
}
