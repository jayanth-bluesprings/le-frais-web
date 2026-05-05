import { Box, LinearProgress, Typography } from '@mui/material'
import { useMemo } from 'react'
import { usePosStore } from '../state/posStore.js'

function sumByMode(bills) {
  const map = new Map()
  for (const b of bills) {
    const mode = b.paymentMode || 'Unknown'
    map.set(mode, (map.get(mode) || 0) + Number(b.amount || 0))
  }
  return Array.from(map.entries())
    .map(([mode, amount]) => ({ mode, amount }))
    .sort((a, b) => b.amount - a.amount)
}

export function SalesAnalysisPanel() {
  const bills = usePosStore((s) => s.bills)
  const modes = useMemo(() => sumByMode(bills), [bills])
  const total = useMemo(() => modes.reduce((s, m) => s + m.amount, 0), [modes])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      <Typography variant="body2" color="text.secondary">
        Payment split
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {modes.map((m) => {
          const pct = total <= 0 ? 0 : (m.amount / total) * 100
          return (
            <Box key={m.mode}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Typography sx={{ fontWeight: 800, minWidth: 90 }}>{m.mode}</Typography>
                <Box sx={{ flex: 1 }} />
                <Typography sx={{ fontWeight: 900 }}>₹ {m.amount.toFixed(2)}</Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={pct}
                sx={{
                  height: 10,
                  borderRadius: 999,
                  bgcolor: '#eef2f7',
                  '& .MuiLinearProgress-bar': { borderRadius: 999 },
                }}
              />
            </Box>
          )
        })}
        {modes.length === 0 && (
          <Box sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>
            No sales yet.
          </Box>
        )}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
        <Typography variant="body2" color="text.secondary">
          Total
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Typography sx={{ fontWeight: 900 }}>₹ {total.toFixed(2)}</Typography>
      </Box>
    </Box>
  )
}

