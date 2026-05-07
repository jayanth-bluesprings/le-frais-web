import { useState } from 'react';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, TextField, Chip,
  InputAdornment, Avatar, Dialog, DialogTitle, DialogContent,
  DialogActions, Button, Divider, Pagination,
} from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { customersApi } from '../../api/customers.js';
import PageHeader from '../../components/ui/PageHeader.jsx';

const rs = (v) => `₹${Number(v ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const STATUS_COLOR = {
  placed:    'info',
  confirmed: 'primary',
  preparing: 'warning',
  ready:     'success',
  delivered: 'success',
  cancelled: 'error',
};

export default function CustomersPage() {
  const [search, setSearch]   = useState('');
  const [page, setPage]       = useState(1);
  const [selected, setSelected] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', search, page],
    queryFn:  () => customersApi.list({ search: search || undefined, page, limit: 20 }),
    placeholderData: (prev) => prev,
  });

  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ['customer', selected?.id],
    queryFn:  () => customersApi.get(selected.id),
    enabled:  Boolean(selected),
  });

  const customers = data?.data || [];
  const totalPages = data ? Math.ceil(data.total / 20) : 1;

  return (
    <Box>
      <PageHeader title="Customer CRM" subtitle="View and manage your customer base" />

      <Box sx={{ mb: 3 }}>
        <TextField
          placeholder="Search by name, email or phone…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} /></InputAdornment> }}
          sx={{ width: 360 }}
        />
      </Box>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Customer</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell align="right">Orders</TableCell>
                <TableCell align="right">Total Spent</TableCell>
                <TableCell>Last Order</TableCell>
                <TableCell>Member Since</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>Loading…</TableCell></TableRow>
              ) : customers.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>No customers found</TableCell></TableRow>
              ) : customers.map((c) => (
                <TableRow
                  key={c.id}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => setSelected(c)}
                >
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar sx={{ width: 32, height: 32, bgcolor: 'info.main', fontSize: '0.8rem', fontWeight: 700 }}>
                        {c.name?.[0]?.toUpperCase() || '?'}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>{c.name || 'Guest'}</Typography>
                        <Typography variant="caption" color="text.secondary">{c.email || '—'}</Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell><Typography variant="body2">{c.phone || '—'}</Typography></TableCell>
                  <TableCell align="right"><Typography variant="body2" fontWeight={600}>{c.total_orders}</Typography></TableCell>
                  <TableCell align="right"><Typography variant="body2" fontWeight={600} color="primary.main">{rs(c.total_spent)}</Typography></TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {c.last_order_at ? new Date(c.last_order_at).toLocaleDateString('en-IN') : '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {new Date(c.created_at).toLocaleDateString('en-IN')}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <Pagination count={totalPages} page={page} onChange={(_, v) => setPage(v)} color="primary" size="small" />
          </Box>
        )}
      </Card>

      {/* Customer Detail Dialog */}
      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} maxWidth="sm" fullWidth>
        {selected && (
          <>
            <DialogTitle>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Avatar sx={{ bgcolor: 'info.main', fontWeight: 700 }}>
                  {selected.name?.[0]?.toUpperCase() || '?'}
                </Avatar>
                <Box>
                  <Typography fontWeight={700}>{selected.name || 'Guest'}</Typography>
                  <Typography variant="caption" color="text.secondary">{selected.email || selected.phone || '—'}</Typography>
                </Box>
              </Box>
            </DialogTitle>
            <DialogContent dividers>
              {detailLoading ? (
                <Typography color="text.secondary">Loading…</Typography>
              ) : detail ? (
                <>
                  <Box sx={{ display: 'flex', gap: 3, mb: 2 }}>
                    {[
                      { label: 'Total Orders', value: detail.total_orders },
                      { label: 'Total Spent',  value: rs(detail.total_spent) },
                      { label: 'Member Since', value: new Date(detail.created_at).toLocaleDateString('en-IN') },
                    ].map(({ label, value }) => (
                      <Box key={label} sx={{ flex: 1, textAlign: 'center', p: 1.5, bgcolor: 'background.default', borderRadius: 2 }}>
                        <Typography variant="h6" fontWeight={700}>{value}</Typography>
                        <Typography variant="caption" color="text.secondary">{label}</Typography>
                      </Box>
                    ))}
                  </Box>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" sx={{ mb: 1.5 }}>Recent Orders</Typography>
                  {detail.recent_orders?.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">No orders yet</Typography>
                  ) : detail.recent_orders?.map((o) => (
                    <Box key={o.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>#{o.order_number}</Typography>
                        <Typography variant="caption" color="text.secondary">{new Date(o.created_at).toLocaleString('en-IN')}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Chip label={o.status} size="small" color={STATUS_COLOR[o.status] || 'default'} />
                        <Typography variant="body2" fontWeight={600}>{rs(o.total_amount)}</Typography>
                      </Box>
                    </Box>
                  ))}
                </>
              ) : null}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelected(null)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}
