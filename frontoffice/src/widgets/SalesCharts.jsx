import { Box } from '@mui/material'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { format, parseISO, subDays } from 'date-fns'
import { useMemo } from 'react'
import { usePosStore } from '../state/posStore.js'

function buildDailySeries(bills) {
  const days = Array.from({ length: 14 }).map((_, i) => subDays(new Date(), 13 - i))
  const map = new Map(days.map((d) => [format(d, 'yyyy-MM-dd'), 0]))
  for (const b of bills) {
    const key = format(parseISO(b.createdAt), 'yyyy-MM-dd')
    if (map.has(key)) map.set(key, map.get(key) + Number(b.amount || 0))
  }
  return days.map((d) => {
    const key = format(d, 'yyyy-MM-dd')
    return { day: format(d, 'dd MMM'), sales: Number(map.get(key) || 0) }
  })
}

export function SalesCharts() {
  const bills = usePosStore((s) => s.bills)
  const data = useMemo(() => buildDailySeries(bills), [bills])

  return (
    <Box sx={{ height: 320, width: '100%' }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="day" tickMargin={8} />
          <YAxis tickMargin={8} />
          <Tooltip formatter={(v) => [`₹ ${Number(v).toFixed(2)}`, 'Sales']} />
          <Legend />
          <Bar dataKey="sales" name="Sales" fill="#0f7a4a" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Box>
  )
}

