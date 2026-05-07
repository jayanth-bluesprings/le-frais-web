import {
  Box,
  Button,
  Checkbox,
  Chip,
  Collapse,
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
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded'
import KeyboardArrowUpRoundedIcon from '@mui/icons-material/KeyboardArrowUpRounded'
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded'
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded'
import { usePosStore } from '../state/posStore.js'

function PaymentModeChip({ mode }) {
  const theme = useTheme()
  const lower = (mode || '').toLowerCase()
  const isCash    = lower === 'cash'
  const isDigital = lower === 'upi' || lower === 'googlepay' || lower === 'phonepay' || lower === 'paytm'
  const isCard    = lower === 'card'

  const color = isCash ? 'success' : isDigital ? 'info' : isCard ? 'secondary' : 'default'

  return (
    <Chip
      size="small"
      label={mode}
      sx={{
        fontWeight: 800,
        fontSize: 10,
        height: 20,
        borderRadius: 1.5,
        bgcolor: alpha(theme.palette[color]?.main || theme.palette.text.secondary, 0.1),
        borderColor: alpha(theme.palette[color]?.main || theme.palette.text.secondary, 0.2),
        color: `${color}.main`,
        border: '1px solid',
      }}
    />
  )
}

function BillDetail({ bill }) {
  const theme = useTheme()
  const hasDiscount = Number(bill.discount) > 0

  return (
    <Box sx={{ px: 3, py: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.025) }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems="flex-start">
        {/* Items */}
        <Box flex={1}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Items Ordered
          </Typography>
          <Stack spacing={0.5} mt={0.5}>
            {(bill.lines || []).length === 0 ? (
              <Typography variant="caption" color="text.secondary">No item details available</Typography>
            ) : (bill.lines || []).map((line, i) => (
              <Box key={i}>
                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {line.qty}× {line.name}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                    ₹{(line.price * line.qty).toFixed(0)}
                  </Typography>
                </Stack>
                {line.notes && (
                  <Typography variant="caption" sx={{ color: 'warning.main', fontStyle: 'italic', pl: 2 }}>
                    "{line.notes}"
                  </Typography>
                )}
              </Box>
            ))}
          </Stack>
        </Box>

        {/* Bill Breakdown */}
        <Box sx={{ minWidth: 200 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Bill Breakdown
          </Typography>
          <Stack spacing={0.5} mt={0.5}>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">Subtotal</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(bill.subtotal).toFixed(0)}</Typography>
            </Stack>
            {hasDiscount && (
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="error.main">Discount</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'error.main' }}>−₹{Number(bill.discount).toFixed(0)}</Typography>
              </Stack>
            )}
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">GST (5%)</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(bill.tax).toFixed(0)}</Typography>
            </Stack>
            <Divider sx={{ my: 0.5 }} />
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2" sx={{ fontWeight: 900 }}>Total</Typography>
              <Typography variant="body2" sx={{ fontWeight: 900, color: 'primary.main' }}>₹{Number(bill.amount).toFixed(0)}</Typography>
            </Stack>
          </Stack>
        </Box>

        {/* Handover status */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Handover
          </Typography>
          <Stack direction="row" alignItems="center" spacing={0.5} mt={0.5}>
            {bill.handedOver
              ? <><CheckCircleOutlineRoundedIcon fontSize="small" sx={{ color: 'success.main' }} /><Typography variant="body2" sx={{ fontWeight: 700, color: 'success.main' }}>Served</Typography></>
              : <><PendingActionsRoundedIcon fontSize="small" sx={{ color: 'warning.main' }} /><Typography variant="body2" sx={{ fontWeight: 700, color: 'warning.main' }}>Pending</Typography></>
            }
          </Stack>
        </Box>
      </Stack>
    </Box>
  )
}

export function BillsTable() {
  const theme = useTheme()
  const bills = usePosStore((s) => s.bills)
  const [q,          setQ]          = useState('')
  const [selected,   setSelected]   = useState(() => new Set())
  const [expandedId, setExpandedId] = useState(null)

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return bills
    return bills.filter((b) =>
      String(b.billNo).includes(query) ||
      (b.tableName    || '').toLowerCase().includes(query) ||
      (b.customerName || '').toLowerCase().includes(query) ||
      (b.phone        || '').toLowerCase().includes(query)
    )
  }, [bills, q])

  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id))

  function toggleExpand(id) {
    setExpandedId((prev) => (prev === id ? null : id))
  }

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
        <Button
          variant="outlined"
          size="small"
          startIcon={<SyncRoundedIcon />}
          sx={{ borderRadius: 2.5, fontWeight: 700, px: 2 }}
        >
          Sync
        </Button>
      </Box>

      <TableContainer sx={{ maxHeight: 'calc(100vh - 380px)' }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox" sx={{ bgcolor: 'background.paper', width: 40 }} />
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
              <TableCell sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>CUSTOMER</TableCell>
              <TableCell align="right" sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>AMOUNT</TableCell>
              <TableCell align="center" sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>PAYMENT</TableCell>
              <TableCell align="center" sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>HANDOVER</TableCell>
              <TableCell sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: 'background.paper' }}>DATE & TIME</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((b) => {
              const isOpen = expandedId === b.id
              return (
                <>
                  <TableRow
                    key={b.id}
                    hover
                    sx={{
                      cursor: 'pointer',
                      bgcolor: isOpen ? alpha(theme.palette.primary.main, 0.04) : 'transparent',
                      '& td': { borderBottom: isOpen ? 0 : undefined },
                    }}
                    onClick={() => toggleExpand(b.id)}
                  >
                    <TableCell padding="checkbox" sx={{ width: 40 }}>
                      <IconButton size="small" onClick={(e) => { e.stopPropagation(); toggleExpand(b.id) }}>
                        {isOpen ? <KeyboardArrowUpRoundedIcon fontSize="small" /> : <KeyboardArrowDownRoundedIcon fontSize="small" />}
                      </IconButton>
                    </TableCell>
                    <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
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
                    <TableCell sx={{ fontWeight: 700 }}>{b.tableName || '—'}</TableCell>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>{b.type}</Typography>
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{b.customerName || 'Walk-in'}</Typography>
                        {b.phone && <Typography variant="caption" color="text.secondary">{b.phone}</Typography>}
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
                    <TableCell align="center">
                      {b.handedOver
                        ? <CheckCircleOutlineRoundedIcon fontSize="small" sx={{ color: 'success.main' }} />
                        : <PendingActionsRoundedIcon fontSize="small" sx={{ color: 'warning.main' }} />
                      }
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                        {format(parseISO(b.createdAt), 'dd MMM, hh:mm a')}
                      </Typography>
                    </TableCell>
                  </TableRow>

                  {/* Expandable detail row */}
                  <TableRow key={`${b.id}-detail`}>
                    <TableCell colSpan={10} sx={{ p: 0, border: isOpen ? undefined : 0 }}>
                      <Collapse in={isOpen} timeout="auto" unmountOnExit>
                        <BillDetail bill={b} />
                      </Collapse>
                    </TableCell>
                  </TableRow>
                </>
              )
            })}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={10}>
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
