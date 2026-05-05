import { useState } from 'react';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Button, IconButton, Avatar,
  Chip, Switch, TextField, InputAdornment, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Select, MenuItem, Alert,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  Search as SearchIcon, Category as CatIcon, Close as CloseIcon,
  DragIndicator as DragIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { categoriesApi } from '../../api/categories.js';
import ImageUpload from '../../components/ui/ImageUpload.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';

const EMPTY = { name: '', description: '', imageUrl: '', icon: '', displayOrder: '', parentCategoryId: '', isActive: true };

function CategoryFormDialog({ open, onClose, initial, categories }) {
  const qc = useQueryClient();
  const [form, setForm] = useState(initial || EMPTY);
  const [err, setErr] = useState('');

  const isEdit = Boolean(initial?.id);

  const mutation = useMutation({
    mutationFn: isEdit
      ? (data) => categoriesApi.update(initial.id, data)
      : (data) => categoriesApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      onClose();
    },
    onError: (e) => setErr(e.response?.data?.message || 'Save failed'),
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setErr('Category name is required'); return; }
    setErr('');
    mutation.mutate({
      name:             form.name.trim(),
      description:      form.description || null,
      imageUrl:         form.imageUrl || null,
      icon:             form.icon || null,
      displayOrder:     parseInt(form.displayOrder, 10) || 0,
      parentCategoryId: form.parentCategoryId || null,
      isActive:         form.isActive,
    });
  };

  const parentOptions = categories?.filter((c) => c.id !== initial?.id) || [];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CatIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {isEdit ? 'Edit Category' : 'Add Category'}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose}><CloseIcon /></IconButton>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 1 }}>
          {err && <Alert severity="error" sx={{ mb: 2, borderRadius: '8px' }}>{err}</Alert>}

          <Box sx={{ display: 'flex', gap: 2, mb: 2.5 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 0.75, display: 'block', fontWeight: 600 }}>
                Category Image
              </Typography>
              <ImageUpload value={form.imageUrl} onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
            </Box>
            <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label="Category Name *"
                value={form.name}
                onChange={set('name')}
                fullWidth
                autoFocus
              />
              <TextField
                label="Description"
                value={form.description}
                onChange={set('description')}
                fullWidth
                multiline
                rows={2}
              />
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Parent Category (optional)</InputLabel>
              <Select
                value={form.parentCategoryId}
                onChange={set('parentCategoryId')}
                label="Parent Category (optional)"
              >
                <MenuItem value=""><em>None (Top-level)</em></MenuItem>
                {parentOptions.map((c) => (
                  <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Sort Order"
              value={form.displayOrder}
              onChange={set('displayOrder')}
              type="number"
              sx={{ width: 130 }}
            />
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Switch
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              color="primary"
            />
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              Active {form.isActive ? '(visible in menu)' : '(hidden from menu)'}
            </Typography>
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} variant="outlined" color="inherit">Cancel</Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>
            {mutation.isPending ? <CircularProgress size={20} color="inherit" /> : isEdit ? 'Save Changes' : 'Create Category'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default function CategoriesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  const deleteMutation = useMutation({
    mutationFn: () => categoriesApi.remove(deleting.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); setDeleting(null); },
  });

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd  = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (cat) => { setEditing(cat); setDialogOpen(true); };
  const closeDialog = () => { setDialogOpen(false); setEditing(null); };

  return (
    <Box>
      <PageHeader
        title={`Categories (${categories.length})`}
        subtitle="Manage your menu categories and hierarchy"
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
            Add Category
          </Button>
        }
      />

      {/* Toolbar */}
      <Box sx={{ mb: 2, display: 'flex', gap: 1.5 }}>
        <TextField
          placeholder="Search categories…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              </InputAdornment>
            ),
          }}
          sx={{ width: 280 }}
        />
      </Box>

      {/* Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Image</TableCell>
                <TableCell>Category Name</TableCell>
                <TableCell>Parent Category</TableCell>
                <TableCell align="center">Items</TableCell>
                <TableCell align="center">Sort</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((__, j) => (
                      <TableCell key={j}><Box sx={{ bgcolor: '#F1F5F9', height: 16, borderRadius: 1 }} /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CatIcon sx={{ fontSize: 48, color: '#CBD5E1', mb: 1, display: 'block', mx: 'auto' }} />
                    <Typography color="text.secondary">
                      {search ? 'No categories match your search' : 'No categories yet. Add your first one!'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((cat, idx) => (
                  <TableRow key={cat.id}>
                    <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{idx + 1}</TableCell>
                    <TableCell>
                      {cat.imageUrl ? (
                        <Avatar
                          src={cat.imageUrl}
                          variant="rounded"
                          sx={{ width: 44, height: 44, borderRadius: '8px' }}
                        />
                      ) : (
                        <Avatar
                          variant="rounded"
                          sx={{ width: 44, height: 44, borderRadius: '8px', bgcolor: '#F1F5F9' }}
                        >
                          <CatIcon sx={{ color: '#94A3B8', fontSize: 20 }} />
                        </Avatar>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{cat.name}</Typography>
                      {cat.description && (
                        <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 200, display: 'block' }}>
                          {cat.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {cat.parentCategoryName ? (
                        <Chip label={cat.parentCategoryName} size="small" variant="outlined" sx={{ borderRadius: '6px' }} />
                      ) : (
                        <Typography variant="caption" color="text.secondary">—</Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={cat.itemCount}
                        size="small"
                        sx={{ bgcolor: '#F0FDF4', color: '#16A34A', fontWeight: 700, minWidth: 32 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2" color="text.secondary">{cat.displayOrder}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={cat.isActive ? 'Active' : 'Inactive'}
                        size="small"
                        sx={{
                          bgcolor: cat.isActive ? '#F0FDF4' : '#FEF2F2',
                          color: cat.isActive ? '#16A34A' : '#EF4444',
                          fontWeight: 600,
                          border: `1px solid ${cat.isActive ? '#BBF7D0' : '#FECACA'}`,
                        }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => openEdit(cat)} sx={{ color: '#0EA5E9' }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => setDeleting(cat)} sx={{ color: '#EF4444' }}>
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
      </Card>

      {/* Add/Edit Dialog */}
      {dialogOpen && (
        <CategoryFormDialog
          open={dialogOpen}
          onClose={closeDialog}
          initial={editing}
          categories={categories}
        />
      )}

      {/* Delete Dialog */}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Category"
        message={`Are you sure you want to delete "${deleting?.name}"? This cannot be undone.`}
        onConfirm={() => deleteMutation.mutate()}
        onClose={() => setDeleting(null)}
        loading={deleteMutation.isPending}
      />
    </Box>
  );
}
