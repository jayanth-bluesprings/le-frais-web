import { Box, Card, CardContent, Grid, Typography } from '@mui/material'
import { format, isSameDay, isSameMonth, parseISO } from 'date-fns'
import { usePosStore } from '../state/posStore.js'

function sumBills(bills) {
  return bills.reduce((s, b) => s + Number(b.amount || 0), 0)
}

function countPayment(bills, mode) {
  return bills.filter((b) => (b.paymentMode || '').toLowerCase() === mode.toLowerCase()).length
}

export function KpiRow() {
  const bills = usePosStore((s) => s.bills)
  const today = new Date()
  const todayBills = bills.filter((b) => isSameDay(parseISO(b.createdAt), today))
  const monthBills = bills.filter((b) => isSameMonth(parseISO(b.createdAt), today))

  const cards = [
    {
      title: "Today's Sales",
      value: `₹ ${sumBills(todayBills).toFixed(2)}`,
      hint: `${todayBills.length} bills`,
    },
    {
      title: 'Total Sales',
      value: `₹ ${sumBills(bills).toFixed(2)}`,
      hint: `${bills.length} bills`,
    },
    {
      title: 'This Month',
      value: `₹ ${sumBills(monthBills).toFixed(2)}`,
      hint: format(today, 'MMM yyyy'),
    },
    { title: 'Cash', value: `${countPayment(todayBills, 'Cash')}`, hint: 'today' },
    { title: 'GooglePay', value: `${countPayment(todayBills, 'GooglePay')}`, hint: 'today' },
    { title: 'Card', value: `${countPayment(todayBills, 'Card')}`, hint: 'today' },
    { title: 'IP Address', value: '192.168.1.40', hint: 'Local' },
  ]

  return (
    <Grid container spacing={2.5}>
      {cards.map((c) => (
        <Grid key={c.title} item xs={12} sm={6} lg={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>
                {c.title}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mt: 0.5 }}>
                <Typography sx={{ fontWeight: 900, fontSize: 20 }}>{c.value}</Typography>
                <Typography variant="body2" color="text.secondary">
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

