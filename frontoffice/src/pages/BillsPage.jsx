import { Box, Card, CardContent, Typography, useTheme, alpha, Stack, Button, Grid } from '@mui/material'
import { BillsTable } from '../reports/BillsTable.jsx'
import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded'
import ReceiptRoundedIcon from '@mui/icons-material/ReceiptRounded'
import CurrencyRupeeRoundedIcon from '@mui/icons-material/CurrencyRupeeRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import { usePosStore } from '../state/posStore.js'
import { useMemo } from 'react'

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

export function BillsPage() {
  const theme = useTheme()
  const bills = usePosStore((s) => s.bills)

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

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>Bills & Payments</Typography>
          <Typography variant="body2" color="text.secondary">
            Complete log of all settled orders and payment receipts.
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

      {/* Table */}
      <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
        <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
          <BillsTable />
        </CardContent>
      </Card>
    </Box>
  )
}

