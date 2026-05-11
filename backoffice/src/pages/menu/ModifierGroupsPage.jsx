import { useState } from 'react';
import {
  Box, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  FormControl, InputLabel, Select, MenuItem, Switch, Alert,
  CircularProgress, Divider, Stack, Grid,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  Settings as OptionsIcon,
  Tune as TuneIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { modifierGroupsApi } from '../../api/modifierGroups.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';

// ── Group Form Dialog ─────────────────────────────────────────────────────────

const EMPTY_GROUP = {
  name: '', selectionType: 'multi', isRequired: false,
  minSelections: 0, maxSelections: '',
};

function GroupDialog({ open, onClose, initial }) {
  const qc = useQueryClient();
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState(() =>
    isEdit
      ? {
          name:          initial.name,
          selectionType: initial.selectionType,
          isRequired:    initial.isRequired,
          minSelections: initial.minSelections ?? 0,
          maxSelections: initial.maxSelections ?? '',
        }
      : EMPTY_GROUP
  );
  const [err, setErr] = useState('');

  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit ? modifierGroupsApi.update(initial.id, data) : modifierGroupsApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['modifier-groups'] }); onClose(); },
    onError:   (e) => setErr(e.response?.data?.message || 'Save failed'),
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setErr('Group name is required'); return; }
    setErr('');
    mutation.mutate({
      ...form,
      minSelections: parseInt(form.minSelections, 10) || 0,
      maxSelections: form.maxSelections !== '' ? parseInt(form.maxSelections, 10) : null,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TuneIcon color="primary" />
          <Typography variant="h6" fontWeight={700}>
            {isEdit ? 'Edit Modifier Group' : 'New Modifier Group'}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose}><CloseIcon /></IconButton>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 1 }}>
          {err && <Alert severity="error" sx={{ mb: 2, borderRadius: '8px' }}>{err}</Alert>}

          <Grid container spacing={2.5}>
            <Grid item xs={12}>
              <TextField
                label="Group Name *"
                value={form.name}
                onChange={set('name')}
                fullWidth
                autoFocus
                placeholder='e.g. "Choose Size", "Extra Toppings"'
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Selection Type</InputLabel>
                <Select value={form.selectionType} onChange={set('selectionType')} label="Selection Type">
                  <MenuItem value="single">Single Choice (Radio)</MenuItem>
                  <MenuItem value="multi">Multiple Choice (Checkbox)</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, height: '100%', pt: 0.5 }}>
                <Switch
                  checked={form.isRequired}
                  onChange={() => setForm((f) => ({ ...f, isRequired: !f.isRequired }))}
                  color="primary"
                />
                <Box>
                  <Typography variant="body2" fontWeight={600}>Required</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Customer must select before ordering
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {form.selectionType === 'multi' && (
              <>
                <Grid item xs={6}>
                  <TextField
                    label="Min Selections"
                    value={form.minSelections}
                    onChange={set('minSelections')}
                    type="number"
                    fullWidth
                    InputProps={{ inputProps: { min: 0 } }}
                    helperText="0 = no minimum"
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    label="Max Selections"
                    value={form.maxSelections}
                    onChange={set('maxSelections')}
                    type="number"
                    fullWidth
                    InputProps={{ inputProps: { min: 1 } }}
                    helperText="Leave blank for unlimited"
                  />
                </Grid>
              </>
            )}
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} variant="outlined" color="inherit">Cancel</Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>
            {mutation.isPending
              ? <CircularProgress size={20} color="inherit" />
              : isEdit ? 'Save Changes' : 'Create Group'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

// ── Options Manager Dialog ────────────────────────────────────────────────────

const EMPTY_OPTION = { name: '', price: '', isDefault: false, isAvailable: true };

function OptionRow({ opt, groupId, onDeleted }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: opt.name, price: opt.price ?? 0, isDefault: opt.isDefault, isAvailable: opt.isAvailable });
  const [delConfirm, setDelConfirm] = useState(false);

  const updateMut = useMutation({
    mutationFn: () => modifierGroupsApi.updateOption(opt.id, { ...form, price: parseFloat(form.price) || 0 }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['modifier-groups'] }); setEditing(false); },
  });

  const deleteMut = useMutation({
    mutationFn: () => modifierGroupsApi.removeOption(opt.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['modifier-groups'] }); onDeleted?.(); },
  });

  if (editing) {
    return (
      <TableRow sx={{ bgcolor: '#F8FAFC' }}>
        <TableCell>
          <TextField
            size="small"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Option name"
            sx={{ width: 180 }}
            autoFocus
          />
        </TableCell>
        <TableCell>
          <TextField
            size="small"
            value={form.price}
            onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            type="number"
            placeholder="0"
            InputProps={{ startAdornment: <Typography variant="caption" sx={{ mr: 0.25 }}>+₹</Typography> }}
            sx={{ width: 100 }}
          />
        </TableCell>
        <TableCell align="center">
          <Switch
            size="small"
            checked={form.isDefault}
            onChange={() => setForm((f) => ({ ...f, isDefault: !f.isDefault }))}
          />
        </TableCell>
        <TableCell align="center">
          <Switch
            size="small"
            checked={form.isAvailable}
            onChange={() => setForm((f) => ({ ...f, isAvailable: !f.isAvailable }))}
          />
        </TableCell>
        <TableCell align="right">
          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
            <Button size="small" variant="contained" onClick={() => updateMut.mutate()} disabled={updateMut.isPending} sx={{ fontSize: '0.72rem' }}>
              {updateMut.isPending ? <CircularProgress size={14} color="inherit" /> : 'Save'}
            </Button>
            <Button size="small" variant="outlined" color="inherit" onClick={() => setEditing(false)} sx={{ fontSize: '0.72rem' }}>
              Cancel
            </Button>
          </Stack>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <>
      <TableRow hover>
        <TableCell>
          <Typography variant="body2" fontWeight={600}>{opt.name}</Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2" sx={{ color: opt.price > 0 ? '#16A34A' : '#94A3B8', fontWeight: 600 }}>
            {opt.price > 0 ? `+₹${opt.price}` : 'Free'}
          </Typography>
        </TableCell>
        <TableCell align="center">
          {opt.isDefault && <CheckCircleIcon sx={{ fontSize: 16, color: '#16A34A' }} />}
        </TableCell>
        <TableCell align="center">
          <Chip
            label={opt.isAvailable ? 'On' : 'Off'}
            size="small"
            sx={{
              height: 18, fontSize: '0.65rem', fontWeight: 700,
              bgcolor: opt.isAvailable ? '#F0FDF4' : '#FEF2F2',
              color: opt.isAvailable ? '#16A34A' : '#EF4444',
              border: `1px solid ${opt.isAvailable ? '#BBF7D0' : '#FECACA'}`,
            }}
          />
        </TableCell>
        <TableCell align="right">
          <Tooltip title="Edit"><IconButton size="small" onClick={() => setEditing(true)} sx={{ color: '#0EA5E9' }}><EditIcon fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => setDelConfirm(true)} sx={{ color: '#EF4444' }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
        </TableCell>
      </TableRow>

      <ConfirmDialog
        open={delConfirm}
        title="Delete Option"
        message={`Delete "${opt.name}"?`}
        onConfirm={() => deleteMut.mutate()}
        onClose={() => setDelConfirm(false)}
        loading={deleteMut.isPending}
      />
    </>
  );
}

function OptionsDialog({ open, onClose, group }) {
  const qc = useQueryClient();
  const [addForm, setAddForm] = useState(EMPTY_OPTION);
  const [addErr, setAddErr] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const addMut = useMutation({
    mutationFn: () => modifierGroupsApi.addOption(group.id, {
      name: addForm.name,
      price: parseFloat(addForm.price) || 0,
      isDefault: addForm.isDefault,
      isAvailable: addForm.isAvailable,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['modifier-groups'] });
      setAddForm(EMPTY_OPTION);
      setShowAdd(false);
      setAddErr('');
    },
    onError: (e) => setAddErr(e.response?.data?.message || 'Add failed'),
  });

  const handleAdd = () => {
    if (!addForm.name.trim()) { setAddErr('Option name is required'); return; }
    setAddErr('');
    addMut.mutate();
  };

  if (!group) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box>
          <Typography variant="h6" fontWeight={700}>{group.name}</Typography>
          <Typography variant="caption" color="text.secondary">
            {group.selectionType === 'single' ? 'Single choice' : 'Multiple choice'}
            {group.isRequired ? ' · Required' : ' · Optional'}
            {' · '}{group.options?.length || 0} option{(group.options?.length || 0) !== 1 ? 's' : ''}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose}><CloseIcon /></IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 1 }}>
        {/* Add Option form */}
        {showAdd ? (
          <Box sx={{ mb: 2, p: 2, bgcolor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
            {addErr && <Alert severity="error" sx={{ mb: 1.5, borderRadius: '6px', py: 0 }}>{addErr}</Alert>}
            <Grid container spacing={1.5} alignItems="center">
              <Grid item xs={12} sm={4}>
                <TextField
                  size="small"
                  label="Option Name *"
                  value={addForm.name}
                  onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                  fullWidth
                  autoFocus
                  placeholder='e.g. "Large", "Extra Cheese"'
                />
              </Grid>
              <Grid item xs={6} sm={2}>
                <TextField
                  size="small"
                  label="Price (₹)"
                  value={addForm.price}
                  onChange={(e) => setAddForm((f) => ({ ...f, price: e.target.value }))}
                  type="number"
                  fullWidth
                  placeholder="0"
                  helperText="Extra charge"
                />
              </Grid>
              <Grid item xs={6} sm={2}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Switch
                    size="small"
                    checked={addForm.isDefault}
                    onChange={() => setAddForm((f) => ({ ...f, isDefault: !f.isDefault }))}
                  />
                  <Typography variant="caption" fontWeight={600}>Default</Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained" size="small"
                    onClick={handleAdd}
                    disabled={addMut.isPending}
                    startIcon={addMut.isPending ? <CircularProgress size={14} color="inherit" /> : <AddIcon />}
                  >
                    Add Option
                  </Button>
                  <Button size="small" variant="outlined" color="inherit" onClick={() => { setShowAdd(false); setAddErr(''); }}>
                    Cancel
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </Box>
        ) : (
          <Box sx={{ mb: 2 }}>
            <Button startIcon={<AddIcon />} variant="outlined" size="small" onClick={() => setShowAdd(true)}>
              Add Option
            </Button>
          </Box>
        )}

        <Card elevation={0} sx={{ border: '1px solid #E2E8F0', borderRadius: '10px' }}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>Option Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>Price</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.78rem' }}>Default</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.78rem' }}>Available</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.78rem' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(!group.options || group.options.length === 0) ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      No options yet — click "Add Option" to get started
                    </TableCell>
                  </TableRow>
                ) : (
                  group.options.map((opt) => (
                    <OptionRow key={opt.id} opt={opt} groupId={group.id} />
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} variant="contained">Done</Button>
      </DialogActions>
    </Dialog>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ModifierGroupsPage() {
  const qc = useQueryClient();
  const [groupDialog, setGroupDialog]   = useState(null); // null | {mode, group}
  const [optionsGroup, setOptionsGroup] = useState(null); // the group whose options are open
  const [delGroup,     setDelGroup]     = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['modifier-groups'],
    queryFn:  modifierGroupsApi.list,
    staleTime: 30_000,
  });

  const deleteMut = useMutation({
    mutationFn: () => modifierGroupsApi.remove(delGroup.id),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['modifier-groups'] }); setDelGroup(null); },
  });

  const groups = data?.data || [];
  const totalOptions = groups.reduce((s, g) => s + (g.options?.length || 0), 0);
  const requiredCount = groups.filter((g) => g.isRequired).length;

  // Keep optionsGroup in sync with latest data after mutations
  const liveOptionsGroup = optionsGroup
    ? groups.find((g) => g.id === optionsGroup.id) || optionsGroup
    : null;

  return (
    <Box>
      <PageHeader
        title="Modifier Groups"
        subtitle="Define add-ons, variants, and customization options for your menu items"
        action={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setGroupDialog({ mode: 'create', group: null })}
          >
            New Group
          </Button>
        }
      />

      {/* Summary */}
      <Stack direction="row" spacing={1.5} sx={{ mb: 3, flexWrap: 'wrap' }}>
        <Chip
          label={`${groups.length} Group${groups.length !== 1 ? 's' : ''}`}
          sx={{ bgcolor: '#F0F9FF', color: '#0EA5E9', border: '1px solid #BAE6FD', fontWeight: 600 }}
        />
        <Chip
          label={`${totalOptions} Total Options`}
          sx={{ bgcolor: '#F5F3FF', color: '#8B5CF6', border: '1px solid #DDD6FE', fontWeight: 600 }}
        />
        <Chip
          label={`${requiredCount} Required`}
          sx={{ bgcolor: '#FFF7ED', color: '#EA580C', border: '1px solid #FED7AA', fontWeight: 600 }}
        />
      </Stack>

      {/* Table */}
      <Card elevation={0} sx={{ border: '1px solid #E2E8F0', borderRadius: '12px' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                <TableCell sx={{ fontWeight: 700 }}>Group Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Selection Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Required</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Options</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((__, j) => (
                      <TableCell key={j}><Box sx={{ bgcolor: '#F1F5F9', height: 14, borderRadius: 1 }} /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : groups.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                    <TuneIcon sx={{ fontSize: 48, color: '#CBD5E1', display: 'block', mx: 'auto', mb: 1.5 }} />
                    <Typography color="text.secondary" fontWeight={500}>No modifier groups yet</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Create groups like "Choose Size" or "Extra Toppings" to add them to menu items
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                groups.map((group) => (
                  <TableRow key={group.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>{group.name}</Typography>
                      {(group.selectionType === 'multi' && (group.minSelections > 0 || group.maxSelections)) && (
                        <Typography variant="caption" color="text.secondary">
                          {group.minSelections > 0 ? `min ${group.minSelections}` : ''}
                          {group.minSelections > 0 && group.maxSelections ? ' · ' : ''}
                          {group.maxSelections ? `max ${group.maxSelections}` : ''}
                        </Typography>
                      )}
                    </TableCell>

                    <TableCell>
                      <Chip
                        label={group.selectionType === 'single' ? 'Single Choice' : 'Multi Choice'}
                        size="small"
                        sx={{
                          fontSize: '0.72rem', fontWeight: 600, height: 22,
                          bgcolor: group.selectionType === 'single' ? '#EFF6FF' : '#F5F3FF',
                          color:   group.selectionType === 'single' ? '#2563EB' : '#7C3AED',
                          border:  `1px solid ${group.selectionType === 'single' ? '#BFDBFE' : '#DDD6FE'}`,
                        }}
                      />
                    </TableCell>

                    <TableCell>
                      {group.isRequired ? (
                        <Chip
                          label="Required"
                          size="small"
                          sx={{ fontSize: '0.72rem', fontWeight: 600, height: 22, bgcolor: '#FFF7ED', color: '#EA580C', border: '1px solid #FED7AA' }}
                        />
                      ) : (
                        <Typography variant="caption" color="text.secondary">Optional</Typography>
                      )}
                    </TableCell>

                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" fontWeight={600}>
                          {group.options?.length || 0}
                        </Typography>
                        {group.options?.length > 0 && (
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 160 }}>
                            {group.options.slice(0, 3).map((o) => o.name).join(', ')}
                            {group.options.length > 3 ? '…' : ''}
                          </Typography>
                        )}
                      </Box>
                    </TableCell>

                    <TableCell align="center">
                      <Stack direction="row" spacing={0.5} justifyContent="center">
                        <Tooltip title="Manage Options">
                          <IconButton
                            size="small"
                            onClick={() => setOptionsGroup(group)}
                            sx={{ color: '#8B5CF6', '&:hover': { bgcolor: '#F5F3FF' } }}
                          >
                            <OptionsIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit Group">
                          <IconButton
                            size="small"
                            onClick={() => setGroupDialog({ mode: 'edit', group })}
                            sx={{ color: '#0EA5E9', '&:hover': { bgcolor: '#F0F9FF' } }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Group">
                          <IconButton
                            size="small"
                            onClick={() => setDelGroup(group)}
                            sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEF2F2' } }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Group create/edit dialog */}
      {groupDialog && (
        <GroupDialog
          open
          onClose={() => setGroupDialog(null)}
          initial={groupDialog.mode === 'edit' ? groupDialog.group : null}
        />
      )}

      {/* Options manager dialog */}
      <OptionsDialog
        open={Boolean(optionsGroup)}
        onClose={() => setOptionsGroup(null)}
        group={liveOptionsGroup}
      />

      {/* Delete confirm */}
      <ConfirmDialog
        open={Boolean(delGroup)}
        title="Delete Modifier Group"
        message={`Delete "${delGroup?.name}"? All ${delGroup?.options?.length || 0} option${(delGroup?.options?.length || 0) !== 1 ? 's' : ''} will also be removed.`}
        onConfirm={() => deleteMut.mutate()}
        onClose={() => setDelGroup(null)}
        loading={deleteMut.isPending}
      />
    </Box>
  );
}
