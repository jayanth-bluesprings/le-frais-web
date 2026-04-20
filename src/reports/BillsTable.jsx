import {
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useTheme,
  alpha,
  IconButton,
  InputAdornment,
} from '@mui/material'
import { useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import SyncRoundedIcon from '@mui/icons-material/SyncRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import { usePosStore } from '../state/posStore.js'

function PaymentModeChip({ mode }) {
  const theme = useTheme()
  const lower = (mode || '').toLowerCase()
  const isCash = lower === 'cash'
  const isDigital = lower === 'upi' || lower === 'googlepay' || lower === 'paytm'
  const isCard = lower === 'card'

  const color = isCash ? 'success' : isDigital ? 'info' : isCard ? 'secondary' : 'default'
  
  return (
    <Chip
      size="small"
      label={mode}
      color={color}
      sx={{ 
        fontWeight: 800, 
        fontSize: 10, 
        height: 20, 
        borderRadius: 1.5,
        bgcolor: alpha(theme.palette[color]?.main || theme.palette.text.secondary, 0.1),
        borderColor: alpha(theme.palette[color]?.main || theme.palette.text.secondary, 0.2),
        color: `${color}.main`,
        border: '1px solid'
      }}
    />
  )
}

export function BillsTable() {
  const theme = useTheme()
  const bills = usePosStore((s) => s.bills)
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(() => new Set())

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return bills
    return bills.filter((b) => {
      return (
        String(b.billNo).includes(query) ||
        (b.tableName || '').toLowerCase().includes(query) ||
        (b.customerName || '').toLowerCase().includes(query) ||
        (b.phone || '').toLowerCase().includes(query)
      )
    })
  }, [bills, q])

  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id))

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
        <TextField
          size="small"
          placeholder="Search number, table, or customer..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 3, bgcolor: alpha(theme.palette.background.default, 0.5) } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
          }}
        />
        <Stack direction="row" spacing={1}>
          <Button 
            variant="outlined" 
            size="small" 
            startIcon={<SyncRoundedIcon />}
            sx={{ borderRadius: 2.5, fontWeight: 700, px: 2 }}
          >
            Sync
          </Button>
          <IconButton size="small" sx={{ borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
            <MoreVertRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      <TableContainer sx={{ maxHeight: 'calc(100vh - 380px)' }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox" sx={{ bgcolor: 'background.paper' }}>
                <Checkbox
                  size="small"
                  checked={allChecked}
                  indeterminate={!allChecked && selected.size > 0}
                  onChange={(e) => {
                    const next = new Set(selected)
                    if (e.target.checked) rows.forEach((r) => next.add(r.id))
                    else rows.forEach((r) => next.delete(r.id))
                    setSelected(next)
                  }}
                />
              </TableCell>
              <TableCell sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>BILL NO</TableCell>
              <TableCell sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>TABLE</TableCell>
              <TableCell sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>ORDER TYPE</TableCell>
              <TableCell sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>STATUS</TableCell>
              <TableCell sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>CUSTOMER</TableCell>
              <TableCell align="right" sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>AMOUNT</TableCell>
              <TableCell align="center" sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>PAYMENT</TableCell>
              <TableCell sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>DATE & TIME</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((b) => (
              <TableRow key={b.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                <TableCell padding="checkbox">
                  <Checkbox
                    size="small"
                    checked={selected.has(b.id)}
                    onChange={(e) => {
                      const next = new Set(selected)
                      if (e.target.checked) next.add(b.id)
                      else next.delete(b.id)
                      setSelected(next)
                    }}
                  />
                </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>#{b.billNo}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{b.tableName || '-'}</TableCell>
                <TableCell>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>{b.type}</Typography>
                </TableCell>
                <TableCell>
                  <Chip 
                    size="small" 
                    label={b.status} 
                    color="success" 
                    sx={{ height: 20, fontSize: 10, fontWeight: 900, borderRadius: 1 }} 
                  />
                </TableCell>
                <TableCell>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{b.customerName || 'Walk-in'}</Typography>
                    <Typography variant="caption" color="text.secondary">{b.phone || ''}</Typography>
                  </Box>
                </TableCell>
                <TableCell align="right">
                  <Typography sx={{ fontWeight: 900, color: 'primary.main' }}>
                    ₹{Number(b.amount).toFixed(0)}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <PaymentModeChip mode={b.paymentMode} />
                </TableCell>
                <TableCell>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                    {format(parseISO(b.createdAt), 'dd MMM, hh:mm a')}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={9}>
                  <Box sx={{ py: 12, textAlign: 'center', opacity: 0.5 }}>
                    <ReceiptLongRoundedIcon sx={{ fontSize: 48, mb: 1.5, color: 'text.secondary' }} />
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>No Bills Found</Typography>
                    <Typography variant="body2">Try adjusting your search or sync your local data.</Typography>
                  </Box>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}

