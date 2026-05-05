import { Box, Divider, Stack, Typography } from '@mui/material'
import { useMemo } from 'react'
import { usePosStore } from '../state/posStore.js'

export function ItemsReport() {
  const orders = usePosStore((s) => s.orders)
  const top = useMemo(() => {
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
      .slice(0, 6)
  }, [orders])

  return (
    <Box>
      <Typography sx={{ fontWeight: 900, mb: 1 }}>Items Report (Top)</Typography>
      <Stack spacing={1}>
        {top.map((t) => (
          <Box key={t.name} sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography sx={{ fontWeight: 800 }} noWrap>
              {t.name}
            </Typography>
            <Box sx={{ flex: 1 }} />
            <Typography sx={{ fontWeight: 900 }}>{t.qty}</Typography>
          </Box>
        ))}
        {top.length === 0 && (
          <Box sx={{ py: 3, textAlign: 'center', color: 'text.secondary' }}>
            No billed orders yet.
          </Box>
        )}
      </Stack>
      <Divider sx={{ mt: 1.25 }} />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Once you settle bills in POS, this list will populate automatically.
      </Typography>
    </Box>
  )
}

