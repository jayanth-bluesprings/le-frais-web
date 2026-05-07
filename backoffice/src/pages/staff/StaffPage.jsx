import { useState } from 'react';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Button, TextField, Chip,
  Avatar, Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Select, MenuItem, IconButton,
  Tooltip, InputAdornment, Alert, Switch, FormControlLabel,
} from '@mui/material';
import {
  PersonAdd as PersonAddIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  LockReset as LockResetIcon,
  PersonOff as PersonOffIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { staffApi } from '../../api/staff.js';
import PageHeader from '../../components/ui/PageHeader.jsx';

const ROLES = ['owner', 'manager', 'cashier', 'chef', 'waiter'];

const roleColor = {
  owner:   'secondary',
  manager: 'primary',
  cashier: 'info',
  chef:    'warning',
  waiter:  'default',
};

const EMPTY_FORM = { name: '', email: '', password: '', role: 'cashier', phone: '' };

export default function StaffPage() {
  const qc = useQueryClient();
  const [search, setSearch]   = useState('');
  const [dialog, setDialog]   = useState(null); // null | 'create' | 'edit' | 'reset'
  const [selected, setSelected] = useState(null);
  const [form, setForm]       = useState(EMPTY_FORM);
  const [resetPw, setResetPw] = useState('');
  const [showPw, setShowPw]   = useState(false);
  const [err, setErr]         = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['staff', search],
    queryFn:  () => staffApi.list(search ? { search } : {}),
  });

  const createMut = useMutation({
    mutationFn: staffApi.create,
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['staff'] }); closeDialog(); },
    onError:    (e) => setErr(e.response?.data?.error || 'Failed to create staff'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }) => staffApi.update(id, body),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['staff'] }); closeDialog(); },
    onError:    (e) => setErr(e.response?.data?.error || 'Failed to update staff'),
  });

  const resetMut = useMutation({
    mutationFn: ({ id, newPassword }) => staffApi.resetPassword(id, { newPassword }),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['staff'] }); closeDialog(); },
    onError:    (e) => setErr(e.response?.data?.error || 'Failed to reset password'),
  });

  const deactivateMut = useMutation({
    mutationFn: staffApi.deactivate,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['staff'] }),
  });

  const openCreate = () => { setForm(EMPTY_FORM); setErr(''); setDialog('create'); };
  const openEdit   = (s)  => { setSelected(s); setForm({ name: s.name, email: s.email, password: '', role: s.role, phone: s.phone || '' }); setErr(''); setDialog('edit'); };
  const openReset  = (s)  => { setSelected(s); setResetPw(''); setErr(''); setDialog('reset'); };
  const closeDialog = () => { setDialog(null); setSelected(null); setErr(''); };

  const handleSubmit = () => {
    setErr('');
    if (dialog === 'create') {
      createMut.mutate(form);
    } else if (dialog === 'edit') {
      const { password, email, ...rest } = form;
      updateMut.mutate({ id: selected.id, body: rest });
    } else if (dialog === 'reset') {
      resetMut.mutate({ id: selected.id, newPassword: resetPw });
    }
  };

  const staff = data?.data || [];

  return (
    <Box>
      <PageHeader title="Staff Management" subtitle="Manage your restaurant team members and their access" />

      <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'center' }}>
        <TextField
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} /></InputAdornment> }}
          sx={{ width: 320 }}
        />
        <Box flex={1} />
        <Button variant="contained" startIcon={<PersonAddIcon />} onClick={openCreate}>
          Add Staff
        </Button>
      </Box>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Last Login</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>Loading…</TableCell></TableRow>
              ) : staff.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>No staff members found</TableCell></TableRow>
              ) : staff.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: '0.8rem', fontWeight: 700 }}>
                        {s.name?.[0]?.toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>{s.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{s.email}</Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip label={s.role} size="small" color={roleColor[s.role] || 'default'} />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">{s.phone || '—'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={s.is_active ? 'Active' : 'Inactive'}
                      size="small"
                      color={s.is_active ? 'success' : 'default'}
                      variant={s.is_active ? 'filled' : 'outlined'}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {s.last_login ? new Date(s.last_login).toLocaleDateString('en-IN') : 'Never'}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(s)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Reset Password"><IconButton size="small" onClick={() => openReset(s)}><LockResetIcon fontSize="small" /></IconButton></Tooltip>
                    {s.is_active && (
                      <Tooltip title="Deactivate">
                        <IconButton size="small" color="error" onClick={() => deactivateMut.mutate(s.id)}>
                          <PersonOffIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialog === 'create' || dialog === 'edit'} onClose={closeDialog} maxWidth="xs" fullWidth>
        <DialogTitle>{dialog === 'create' ? 'Add Staff Member' : 'Edit Staff Member'}</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {err && <Alert severity="error">{err}</Alert>}
          <TextField label="Full Name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} required />
          <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} required disabled={dialog === 'edit'} />
          {dialog === 'create' && (
            <TextField
              label="Password"
              type={showPw ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
              required
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowPw(v => !v)}>
                      {showPw ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          )}
          <FormControl>
            <InputLabel>Role</InputLabel>
            <Select value={form.role} label="Role" onChange={(e) => setForm(f => ({ ...f, role: e.target.value }))}>
              {ROLES.map(r => <MenuItem key={r} value={r} sx={{ textTransform: 'capitalize' }}>{r}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField label="Phone (optional)" value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={createMut.isPending || updateMut.isPending}>
            {dialog === 'create' ? 'Add Staff' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={dialog === 'reset'} onClose={closeDialog} maxWidth="xs" fullWidth>
        <DialogTitle>Reset Password — {selected?.name}</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {err && <Alert severity="error">{err}</Alert>}
          <TextField
            label="New Password"
            type={showPw ? 'text' : 'password'}
            value={resetPw}
            onChange={(e) => setResetPw(e.target.value)}
            helperText="Minimum 6 characters"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setShowPw(v => !v)}>
                    {showPw ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={handleSubmit} disabled={resetMut.isPending}>
            Reset Password
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
