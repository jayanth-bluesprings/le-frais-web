import { Box, Divider, Stack, Typography } from '@mui/material'
import { useMemo } from 'react'
import { usePosStore } from '../state/posStore.js'

export function PaymentsReport() {
  const bills = usePosStore((s) => s.bills)
  const breakdown = useMemo(() => {
    const map = new Map()
    for (const b of bills) {
      const key = b.paymentMode || 'Unknown'
      map.set(key, (map.get(key) || 0) + Number(b.amount || 0))
    }
    return Array.from(map.entries())
      .map(([mode, amount]) => ({ mode, amount }))
      .sort((a, b) => b.amount - a.amount)
  }, [bills])

  const total = useMemo(() => breakdown.reduce((s, x) => s + x.amount, 0), [breakdown])

  return (
    <Box>
      <Typography sx={{ fontWeight: 900, mb: 1 }}>Payment Report</Typography>
      <Stack spacing={1}>
        {breakdown.map((b) => (
          <Box key={b.mode} sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography sx={{ fontWeight: 800 }}>{b.mode}</Typography>
            <Box sx={{ flex: 1 }} />
            <Typography sx={{ fontWeight: 900 }}>₹ {b.amount.toFixed(2)}</Typography>
          </Box>
        ))}
      </Stack>
      <Divider sx={{ my: 1.25 }} />
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Typography color="text.secondary">Total</Typography>
        <Box sx={{ flex: 1 }} />
        <Typography sx={{ fontWeight: 900 }}>₹ {total.toFixed(2)}</Typography>
      </Box>
    </Box>
  )
}

