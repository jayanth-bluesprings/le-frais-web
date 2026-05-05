import { Box, Button, Divider, MenuItem, Select, Stack, TextField, Typography } from '@mui/material'
import { format, parseISO } from 'date-fns'
import { useMemo, useState } from 'react'
import { usePosStore } from '../state/posStore.js'

export function SalesReport() {
  const bills = usePosStore((s) => s.bills)
  const [type, setType] = useState('All')

  const rows = useMemo(() => {
    if (type === 'All') return bills
    return bills.filter((b) => (b.type || '') === type)
  }, [bills, type])

  const total = useMemo(() => rows.reduce((s, b) => s + Number(b.amount || 0), 0), [rows])

  return (
    <Box>
      <Typography sx={{ fontWeight: 900, mb: 1 }}>Sales Report</Typography>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.25} sx={{ mb: 1.25 }}>
        <TextField size="small" label="From" value={format(new Date(), 'yyyy-MM-dd')} />
        <TextField size="small" label="To" value={format(new Date(), 'yyyy-MM-dd')} />
        <Select size="small" value={type} onChange={(e) => setType(e.target.value)}>
          <MenuItem value="All">All</MenuItem>
          <MenuItem value="Dine In">Dine In</MenuItem>
          <MenuItem value="Pickup">Pickup</MenuItem>
          <MenuItem value="Delivery">Delivery</MenuItem>
        </Select>
        <Box sx={{ flex: 1 }} />
        <Button variant="outlined">Fetch</Button>
        <Button variant="outlined">Export to excel</Button>
        <Button variant="outlined">Print</Button>
        <Button variant="contained">Print to PDF</Button>
      </Stack>
      <Divider sx={{ mb: 1 }} />
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {rows.slice(0, 10).map((b) => (
          <Box
            key={b.id}
            sx={{
              display: 'grid',
              gridTemplateColumns: '64px 1fr 120px 110px',
              gap: 1,
              p: 1,
              borderRadius: 2.5,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              alignItems: 'center',
            }}
          >
            <Typography sx={{ fontWeight: 900 }}>#{b.billNo}</Typography>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800 }} noWrap>
                {b.tableName} • {b.customerName}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {format(parseISO(b.createdAt), 'dd MMM yyyy, h:mm a')}
              </Typography>
            </Box>
            <Typography sx={{ fontWeight: 800 }} noWrap>
              {b.paymentMode}
            </Typography>
            <Typography sx={{ fontWeight: 900, textAlign: 'right' }}>
              ₹ {Number(b.amount).toFixed(2)}
            </Typography>
          </Box>
        ))}
        {rows.length === 0 && (
          <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
            No data for selected filters.
          </Box>
        )}
      </Box>
      <Divider sx={{ mt: 1.5, mb: 0.75 }} />
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Typography color="text.secondary">Total</Typography>
        <Box sx={{ flex: 1 }} />
        <Typography sx={{ fontWeight: 900 }}>₹ {total.toFixed(2)}</Typography>
      </Box>
    </Box>
  )
}

