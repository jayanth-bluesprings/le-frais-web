import { Box, Card, CardContent, Grid, Typography, useTheme, alpha } from '@mui/material'
import {
  Today,
  Leaderboard,
  CalendarMonth,
  Payments,
  QrCodeScanner,
  CreditCard,
  Router,
} from '@mui/icons-material'
import { format, isSameDay, isSameMonth, parseISO } from 'date-fns'
import { usePosStore } from '../state/posStore.js'

function sumBills(bills) {
  return bills.reduce((s, b) => s + Number(b.amount || 0), 0)
}

function countPayment(bills, mode) {
  return bills.filter((b) => (b.paymentMode || '').toLowerCase() === mode.toLowerCase()).length
}

export function KpiRow() {
  const theme = useTheme()
  const bills = usePosStore((s) => s.bills)
  const today = new Date()
  const todayBills = bills.filter((b) => isSameDay(parseISO(b.createdAt), today))
  const monthBills = bills.filter((b) => isSameMonth(parseISO(b.createdAt), today))

  const cards = [
    {
      title: "Today's Sales",
      value: `₹ ${sumBills(todayBills).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      hint: `${todayBills.length} bills`,
      icon: <Today />,
      color: theme.palette.primary.main,
    },
    {
      title: 'Total Sales',
      value: `₹ ${sumBills(bills).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      hint: `${bills.length} bills`,
      icon: <Leaderboard />,
      color: theme.palette.secondary.main,
    },
    {
      title: 'This Month',
      value: `₹ ${sumBills(monthBills).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      hint: format(today, 'MMM yyyy'),
      icon: <CalendarMonth />,
      color: theme.palette.info.main,
    },
    {
      title: 'Cash Payments',
      value: `${countPayment(todayBills, 'Cash')}`,
      hint: 'today',
      icon: <Payments />,
      color: theme.palette.success.main,
    },
    {
      title: 'G-Pay',
      value: `${countPayment(todayBills, 'GooglePay')}`,
      hint: 'today',
      icon: <QrCodeScanner />,
      color: '#4285F4',
    },
    {
      title: 'Card',
      value: `${countPayment(todayBills, 'Card')}`,
      hint: 'today',
      icon: <CreditCard />,
      color: theme.palette.warning.main,
    },
    {
      title: 'Server Box',
      value: '192.168.1.40',
      hint: 'Active',
      icon: <Router />,
      color: theme.palette.grey[600],
    },
  ]

  return (
    <Grid container spacing={3}>
      {cards.map((c) => (
        <Grid key={c.title} item xs={12} sm={6} md={4} lg={3} xl={1.714}>
          <Card
            sx={{
              height: '100%',
              borderRadius: 3,
              boxShadow: '0 4px 20px 0 rgba(0,0,0,0.05)',
              position: 'relative',
              overflow: 'hidden',
              '&::after': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                width: 4,
                height: '100%',
                backgroundColor: c.color,
              },
            }}
          >
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    backgroundColor: alpha(c.color, 0.12),
                    color: c.color,
                    mr: 1.5,
                  }}
                >
                  {c.icon}
                </Box>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 600,
                    color: 'text.secondary',
                    lineHeight: 1.2,
                    fontSize: '0.8rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  {c.title}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                <Typography
                  sx={{
                    fontWeight: 800,
                    fontSize: '1.4rem',
                    color: 'text.primary',
                    lineHeight: 1,
                  }}
                >
                  {c.value}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: 'text.secondary',
                    mt: 0.5,
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    opacity: 0.8,
                  }}
                >
                  {c.hint}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  )
}

