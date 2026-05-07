import { useState } from 'react';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, Typography, Button, IconButton, Avatar,
  Chip, TextField, InputAdornment, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Select, MenuItem, Alert, Switch,
  Tooltip, Grid, Divider,
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  Search as SearchIcon, MenuBook as ItemIcon, Close as CloseIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { itemsApi } from '../../api/items.js';
import { categoriesApi } from '../../api/categories.js';
import ImageUpload from '../../components/ui/ImageUpload.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';

const rs = (cents) => `Rs ${(cents / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const EMPTY_ITEM = {
  name: '', description: '', price: '', cost: '',
  categoryId: '', imageUrl: '', shortCode: '',
  isVeg: false, isSpicy: false, isFeatured: false, isAvailable: true,
  preparationTime: 15, displayOrder: 0, dailyLimit: 10,
};

function ItemFormDialog({ open, onClose, initial, categories }) {
  const qc = useQueryClient();
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState(() =>
    isEdit
      ? {
          name:           initial.name || '',
          description:    initial.description || '',
          price:          initial.price ?? '',
          cost:           initial.cost ?? '',
          categoryId:     initial.categoryId || '',
          imageUrl:       initial.imageUrl || '',
          shortCode:      initial.shortCode || '',
          isVeg:          initial.isVeg ?? false,
          isSpicy:        initial.isSpicy ?? false,
          isFeatured:     initial.isFeatured ?? false,
          isAvailable:    initial.isAvailable ?? true,
          preparationTime: initial.preparationTime ?? 15,
          displayOrder:   initial.displayOrder ?? 0,
          dailyLimit:     initial.dailyLimit ?? 10,
        }
      : EMPTY_ITEM
  );
  const [err, setErr] = useState('');

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? itemsApi.update(initial.id, data) : itemsApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['items'] }); onClose(); },
    onError: (e) => setErr(e.response?.data?.message || 'Save failed'),
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggle = (k) => setForm((f) => ({ ...f, [k]: !f[k] }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setErr('Item name is required'); return; }
    if (!form.price) { setErr('Price is required'); return; }
    setErr('');
    mutation.mutate({
      ...form,
      price:          parseFloat(form.price),
      cost:           parseFloat(form.cost) || 0,
      preparationTime: parseInt(form.preparationTime, 10) || 15,
      displayOrder:   parseInt(form.displayOrder, 10) || 0,
      dailyLimit:     parseInt(form.dailyLimit, 10) || 10,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ItemIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {isEdit ? 'Edit Item' : 'Add Menu Item'}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose}><CloseIcon /></IconButton>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 1 }}>
          {err && <Alert severity="error" sx={{ mb: 2, borderRadius: '8px' }}>{err}</Alert>}

          <Grid container spacing={2.5}>
            {/* Left: Image */}
            <Grid item xs={12} sm="auto">
              <Typography variant="caption" color="text.secondary" sx={{ mb: 0.75, display: 'block', fontWeight: 600 }}>
                Item Image
              </Typography>
              <ImageUpload
                value={form.imageUrl}
                onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                label="Upload Photo"
              />
            </Grid>

            {/* Right: Core fields */}
            <Grid item xs={12} sm>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField label="Item Name *" value={form.name} onChange={set('name')} fullWidth autoFocus />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    label="Price (Rs) *"
                    value={form.price}
                    onChange={set('price')}
                    type="number"
                    fullWidth
                    InputProps={{ inputProps: { min: 0, step: 0.01 } }}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    label="Cost Price (Rs)"
                    value={form.cost}
                    onChange={set('cost')}
                    type="number"
                    fullWidth
                    InputProps={{ inputProps: { min: 0, step: 0.01 } }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField label="Description" value={form.description} onChange={set('description')} fullWidth multiline rows={2} />
                </Grid>
              </Grid>
            </Grid>

            {/* Category + Short Code */}
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Category</InputLabel>
                <Select value={form.categoryId} onChange={set('categoryId')} label="Category">
                  <MenuItem value=""><em>No category</em></MenuItem>
                  {categories?.map((c) => (
                    <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Short Code" value={form.shortCode} onChange={set('shortCode')} fullWidth placeholder="e.g. FF001" />
            </Grid>

            {/* Numeric fields */}
            <Grid item xs={4}>
              <TextField label="Prep. Time (min)" value={form.preparationTime} onChange={set('preparationTime')} type="number" fullWidth />
            </Grid>
            <Grid item xs={4}>
              <TextField label="Daily Limit" value={form.dailyLimit} onChange={set('dailyLimit')} type="number" fullWidth />
            </Grid>
            <Grid item xs={4}>
              <TextField label="Sort Order" value={form.displayOrder} onChange={set('displayOrder')} type="number" fullWidth />
            </Grid>

            {/* Toggles */}
            <Grid item xs={12}>
              <Divider sx={{ mb: 2 }} />
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                {[
                  { key: 'isVeg',       label: 'Vegetarian',  color: '#16A34A' },
                  { key: 'isSpicy',     label: 'Spicy',       color: '#EF4444' },
                  { key: 'isFeatured',  label: 'Featured',    color: '#F59E0B' },
                  { key: 'isAvailable', label: 'Available',   color: '#0EA5E9' },
                ].map(({ key, label, color }) => (
                  <Box key={key} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Switch
                      checked={form[key]}
                      onChange={() => toggle(key)}
                      sx={{ '& .MuiSwitch-thumb': { bgcolor: form[key] ? color : undefined } }}
                    />
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{label}</Typography>
                  </Box>
                ))}
              </Box>
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} variant="outlined" color="inherit">Cancel</Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>
            {mutation.isPending
              ? <CircularProgress size={20} color="inherit" />
              : isEdit ? 'Save Changes' : 'Create Item'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default function ItemsPage() {
  const qc = useQueryClient();
  const [search, setSearch]         = useState('');
  const [categoryFilter, setCatFilter] = useState('');
  const [page, setPage]             = useState(0);
  const [rowsPerPage, setRpP]       = useState(25);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing]       = useState(null);
  const [deleting, setDeleting]     = useState(null);

  const params = {
    search:     search || undefined,
    categoryId: categoryFilter || undefined,
    page:       page + 1,
    limit:      rowsPerPage,
  };

  const { data: itemsData, isLoading } = useQuery({
    queryKey: ['items', params],
    queryFn: () => itemsApi.list(params),
    placeholderData: (prev) => prev,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  const deleteMutation = useMutation({
    mutationFn: () => itemsApi.remove(deleting.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['items'] }); setDeleting(null); },
  });

  const items = itemsData?.data || [];
  const total = itemsData?.meta?.total || 0;

  const openAdd  = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (item) => { setEditing(item); setDialogOpen(true); };
  const closeDialog = () => { setDialogOpen(false); setEditing(null); };

  return (
    <Box>
      <PageHeader
        title={`Menu Items (${total})`}
        subtitle="Add, edit, and manage all your menu items"
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
            Add Item
          </Button>
        }
      />

      {/* Filters toolbar */}
      <Box sx={{ mb: 2, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          placeholder="Search by name or code…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              </InputAdornment>
            ),
          }}
          sx={{ width: 280 }}
        />
        <FormControl size="small" sx={{ width: 200 }}>
          <InputLabel>Category</InputLabel>
          <Select
            value={categoryFilter}
            onChange={(e) => { setCatFilter(e.target.value); setPage(0); }}
            label="Category"
          >
            <MenuItem value="">All Categories</MenuItem>
            {categories.map((c) => (
              <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        {(search || categoryFilter) && (
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            onClick={() => { setSearch(''); setCatFilter(''); setPage(0); }}
          >
            Clear
          </Button>
        )}
      </Box>

      {/* Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Image</TableCell>
                <TableCell>Code</TableCell>
                <TableCell>Item Name</TableCell>
                <TableCell>Price</TableCell>
                <TableCell>Category</TableCell>
                <TableCell align="center">Type</TableCell>
                <TableCell align="center">Daily Limit</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 10 }).map((__, j) => (
                      <TableCell key={j}><Box sx={{ bgcolor: '#F1F5F9', height: 14, borderRadius: 1 }} /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                    <ItemIcon sx={{ fontSize: 48, color: '#CBD5E1', mb: 1, display: 'block', mx: 'auto' }} />
                    <Typography color="text.secondary">No items found</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item, idx) => (
                  <TableRow key={item.id}>
                    <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>
                      {page * rowsPerPage + idx + 1}
                    </TableCell>
                    <TableCell>
                      {item.imageUrl ? (
                        <Avatar src={item.imageUrl} variant="rounded" sx={{ width: 44, height: 44, borderRadius: '8px' }} />
                      ) : (
                        <Avatar variant="rounded" sx={{ width: 44, height: 44, borderRadius: '8px', bgcolor: '#F1F5F9' }}>
                          <ItemIcon sx={{ color: '#94A3B8', fontSize: 20 }} />
                        </Avatar>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace', bgcolor: '#F1F5F9', px: 0.75, py: 0.25, borderRadius: '4px', fontWeight: 600 }}>
                        {item.shortCode || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{item.name}</Typography>
                      {item.categoryName && (
                        <Typography variant="caption" color="text.secondary">{item.categoryName}</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{rs(item.priceCents)}</Typography>
                    </TableCell>
                    <TableCell>
                      {item.categoryName ? (
                        <Chip label={item.categoryName} size="small" variant="outlined" sx={{ borderRadius: '6px', fontSize: '0.72rem' }} />
                      ) : (
                        <Typography variant="caption" color="text.secondary">—</Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}>
                        <Box
                          sx={{
                            width: 22, height: 22,
                            border: `2px solid ${item.isVeg ? '#16A34A' : '#EF4444'}`,
                            borderRadius: '4px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            mx: 'auto',
                          }}
                        >
                          <Box
                            sx={{
                              width: 10, height: 10, borderRadius: '50%',
                              bgcolor: item.isVeg ? '#16A34A' : '#EF4444',
                            }}
                          />
                        </Box>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2">{item.dailyLimit ?? '∞'}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={item.isAvailable ? 'Active' : 'Inactive'}
                        size="small"
                        sx={{
                          bgcolor: item.isAvailable ? '#F0FDF4' : '#FEF2F2',
                          color: item.isAvailable ? '#16A34A' : '#EF4444',
                          fontWeight: 600,
                          border: `1px solid ${item.isAvailable ? '#BBF7D0' : '#FECACA'}`,
                        }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => openEdit(item)} sx={{ color: '#0EA5E9' }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => setDeleting(item)} sx={{ color: '#EF4444' }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => { setRpP(parseInt(e.target.value, 10)); setPage(0); }}
          rowsPerPageOptions={[10, 25, 50, 100]}
          sx={{ borderTop: '1px solid #E2E8F0' }}
        />
      </Card>

      {dialogOpen && (
        <ItemFormDialog
          open={dialogOpen}
          onClose={closeDialog}
          initial={editing}
          categories={categories}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Item"
        message={`Delete "${deleting?.name}"? This action cannot be undone.`}
        onConfirm={() => deleteMutation.mutate()}
        onClose={() => setDeleting(null)}
        loading={deleteMutation.isPending}
      />
    </Box>
  );
}
