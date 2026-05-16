import { useState, useCallback } from 'react';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Button, TextField, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Select, MenuItem, IconButton,
  Tooltip, Alert, Switch, FormControlLabel, InputAdornment,
  Autocomplete, CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  LocalOffer as OfferIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { discountsApi } from '../../api/discounts.js';
import { customersApi } from '../../api/customers.js';
import PageHeader from '../../components/ui/PageHeader.jsx';

const EMPTY = {
  code: '', description: '', discount_type: 'percentage', discount_value: '',
  max_discount: '', min_order_value: '', valid_from: '', valid_till: '',
  max_usage: '', is_active: true, target_label: '',
};

export default function DiscountsPage() {
  const qc = useQueryClient();
  const [filter, setFilter]   = useState('all');
  const [dialog, setDialog]   = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm]       = useState(EMPTY);
  const [err, setErr]         = useState('');
  const [targetCustomers, setTargetCustomers] = useState([]);
  const [customerSearch, setCustomerSearch]   = useState('');
  const [customerOptions, setCustomerOptions] = useState([]);
  const [searchLoading, setSearchLoading]     = useState(false);

  const activeParam = filter === 'active' ? 'true' : filter === 'inactive' ? 'false' : undefined;
  const { data: discounts = [], isLoading } = useQuery({
    queryKey: ['discounts', filter],
    queryFn:  () => discountsApi.list(activeParam !== undefined ? { active: activeParam } : {}),
  });

  const createMut = useMutation({
    mutationFn: discountsApi.create,
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['discounts'] }); closeDialog(); },
    onError:    (e) => setErr(e.response?.data?.error || 'Failed to save'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }) => discountsApi.update(id, body),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['discounts'] }); closeDialog(); },
    onError:    (e) => setErr(e.response?.data?.error || 'Failed to save'),
  });

  const deleteMut = useMutation({
    mutationFn: discountsApi.remove,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['discounts'] }),
  });

  const searchCustomers = useCallback(async (q) => {
    if (!q || q.length < 2) { setCustomerOptions([]); return; }
    setSearchLoading(true);
    try {
      const results = await customersApi.search(q);
      setCustomerOptions(results || []);
    } catch { setCustomerOptions([]); }
    finally { setSearchLoading(false); }
  }, []);

  const openCreate = () => {
    setForm(EMPTY); setErr(''); setTargetCustomers([]); setCustomerOptions([]);
    setDialog('create');
  };
  const openEdit   = (d) => {
    setSelected(d);
    setForm({
      code: d.code, description: d.description || '', discount_type: d.discount_type,
      discount_value: d.discount_value, max_discount: d.max_discount || '',
      min_order_value: d.min_order_value || '', valid_from: d.valid_from ? d.valid_from.slice(0, 10) : '',
      valid_till: d.valid_till ? d.valid_till.slice(0, 10) : '',
      max_usage: d.max_usage || '', is_active: d.is_active,
      target_label: d.target_label || '',
    });
    setTargetCustomers(d.customer_ids
      ? (d.customer_ids_detail || d.customer_ids.map(id => ({ id, first_name: id, last_name: '' })))
      : []);
    setCustomerOptions([]);
    setErr('');
    setDialog('edit');
  };
  const closeDialog = () => {
    setDialog(null); setSelected(null); setErr('');
    setTargetCustomers([]); setCustomerOptions([]);
  };

  const setF = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleSubmit = () => {
    setErr('');
    const body = {
      ...form,
      discount_value: +form.discount_value,
      max_discount:    form.max_discount   ? +form.max_discount   : undefined,
      min_order_value: form.min_order_value ? +form.min_order_value : undefined,
      max_usage:       form.max_usage       ? +form.max_usage       : undefined,
      valid_from:      form.valid_from || undefined,
      valid_till:      form.valid_till || undefined,
      customer_ids:    targetCustomers.length > 0 ? targetCustomers.map(c => c.id) : null,
      target_label:    form.target_label || undefined,
    };
    if (dialog === 'create') createMut.mutate(body);
    else updateMut.mutate({ id: selected.id, body });
  };

  const isExpired = (d) => d.valid_till && new Date(d.valid_till) < new Date();

  return (
    <Box>
      <PageHeader title="Discounts & Offers" subtitle="Create and manage promotional codes" />

      <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'center', flexWrap: 'wrap' }}>
        {['all', 'active', 'inactive'].map((f) => (
          <Chip
            key={f}
            label={f.charAt(0).toUpperCase() + f.slice(1)}
            onClick={() => setFilter(f)}
            color={filter === f ? 'primary' : 'default'}
            variant={filter === f ? 'filled' : 'outlined'}
            sx={{ textTransform: 'capitalize' }}
          />
        ))}
        <Box flex={1} />
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          New Discount
        </Button>
      </Box>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Code</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Value</TableCell>
                <TableCell align="right">Min Order</TableCell>
                <TableCell align="right">Usage</TableCell>
                <TableCell>Target</TableCell>
                <TableCell>Validity</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6, color: 'text.secondary' }}>Loading…</TableCell></TableRow>
              ) : discounts.length === 0 ? (
                <TableRow><TableCell colSpan={9} align="center" sx={{ py: 6, color: 'text.secondary' }}>No discounts found</TableCell></TableRow>
              ) : discounts.map((d) => {
                const expired = isExpired(d);
                return (
                  <TableRow key={d.id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <OfferIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                        <Typography variant="body2" fontWeight={700} sx={{ fontFamily: 'monospace', letterSpacing: '0.05em' }}>
                          {d.code}
                        </Typography>
                      </Box>
                      {d.description && <Typography variant="caption" color="text.secondary">{d.description}</Typography>}
                    </TableCell>
                    <TableCell>
                      <Chip label={d.discount_type} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>
                        {d.discount_type === 'percentage' ? `${d.discount_value}%` : `₹${d.discount_value}`}
                      </Typography>
                      {d.max_discount && <Typography variant="caption" color="text.secondary">max ₹{d.max_discount}</Typography>}
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2">{d.min_order_value ? `₹${d.min_order_value}` : '—'}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2">
                        {d.usage_count}{d.max_usage ? ` / ${d.max_usage}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {d.customer_ids && d.customer_ids.length > 0 ? (
                        <Tooltip title={d.target_label || `${d.customer_ids.length} user(s)`}>
                          <Chip
                            size="small"
                            icon={<PersonIcon sx={{ fontSize: '14px !important' }} />}
                            label={d.target_label || `${d.customer_ids.length} user(s)`}
                            variant="outlined"
                            color="secondary"
                            sx={{ maxWidth: 120 }}
                          />
                        </Tooltip>
                      ) : (
                        <Typography variant="caption" color="text.secondary">All</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {d.valid_till ? (
                        <Typography variant="caption" color={expired ? 'error.main' : 'text.secondary'}>
                          {expired ? 'Expired' : 'Until'} {new Date(d.valid_till).toLocaleDateString('en-IN')}
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.secondary">No expiry</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={d.is_active && !expired ? 'Active' : 'Inactive'}
                        size="small"
                        color={d.is_active && !expired ? 'success' : 'default'}
                        variant={d.is_active && !expired ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(d)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => deleteMut.mutate(d.id)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={Boolean(dialog)} onClose={closeDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{dialog === 'create' ? 'Create Discount Code' : 'Edit Discount Code'}</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {err && <Alert severity="error">{err}</Alert>}
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Code" value={form.code} onChange={setF('code')} required disabled={dialog === 'edit'} sx={{ flex: 1 }} inputProps={{ style: { textTransform: 'uppercase' } }} />
            <FormControl sx={{ minWidth: 160 }}>
              <InputLabel>Type</InputLabel>
              <Select value={form.discount_type} label="Type" onChange={setF('discount_type')}>
                <MenuItem value="percentage">Percentage (%)</MenuItem>
                <MenuItem value="flat">Flat Amount (₹)</MenuItem>
              </Select>
            </FormControl>
          </Box>
          <TextField label="Description (optional)" value={form.description} onChange={setF('description')} />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField
              label={form.discount_type === 'percentage' ? 'Discount %' : 'Discount Amount (₹)'}
              type="number"
              value={form.discount_value}
              onChange={setF('discount_value')}
              required
              sx={{ flex: 1 }}
              InputProps={form.discount_type === 'percentage'
                ? { endAdornment: <InputAdornment position="end">%</InputAdornment> }
                : { startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
            />
            {form.discount_type === 'percentage' && (
              <TextField
                label="Max Discount Cap (₹)"
                type="number"
                value={form.max_discount}
                onChange={setF('max_discount')}
                sx={{ flex: 1 }}
                InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
              />
            )}
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Min Order Value (₹)" type="number" value={form.min_order_value} onChange={setF('min_order_value')} sx={{ flex: 1 }} />
            <TextField label="Max Usage (optional)" type="number" value={form.max_usage} onChange={setF('max_usage')} sx={{ flex: 1 }} />
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Valid From" type="date" value={form.valid_from} onChange={setF('valid_from')} sx={{ flex: 1 }} InputLabelProps={{ shrink: true }} />
            <TextField label="Valid Till" type="date" value={form.valid_till} onChange={setF('valid_till')} sx={{ flex: 1 }} InputLabelProps={{ shrink: true }} />
          </Box>
          <FormControlLabel
            control={<Switch checked={form.is_active} onChange={(e) => setForm(f => ({ ...f, is_active: e.target.checked }))} color="primary" />}
            label="Active"
          />
          <Box>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
              Target Users (leave empty for all customers)
            </Typography>
            <Autocomplete
              multiple
              options={customerOptions}
              value={targetCustomers}
              onChange={(_, val) => setTargetCustomers(val)}
              inputValue={customerSearch}
              onInputChange={(_, val) => {
                setCustomerSearch(val);
                searchCustomers(val);
              }}
              getOptionLabel={(o) => `${o.first_name} ${o.last_name || ''}`.trim() + (o.email ? ` (${o.email})` : '')}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              loading={searchLoading}
              filterOptions={(x) => x}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    key={option.id}
                    label={`${option.first_name} ${option.last_name || ''}`.trim()}
                    size="small"
                    {...getTagProps({ index })}
                  />
                ))
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Search by name or email…"
                  size="small"
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {searchLoading && <CircularProgress size={16} />}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />
            {targetCustomers.length > 0 && (
              <TextField
                label="Target Label (optional)"
                placeholder="e.g. VIP Members, Birthday Offer"
                value={form.target_label}
                onChange={setF('target_label')}
                size="small"
                fullWidth
                sx={{ mt: 1.5 }}
              />
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={createMut.isPending || updateMut.isPending}>
            {dialog === 'create' ? 'Create' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
