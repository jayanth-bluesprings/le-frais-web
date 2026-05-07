import { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, TextField, Button,
  Grid, Divider, Alert, CircularProgress, InputAdornment,
  Snackbar,
} from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../../api/settings.js';
import PageHeader from '../../components/ui/PageHeader.jsx';

const SECTIONS = [
  {
    title: 'Restaurant Profile',
    fields: [
      { key: 'restaurant_name', label: 'Restaurant Name', required: true },
      { key: 'address',         label: 'Address',         multiline: true, rows: 2 },
      { key: 'phone',           label: 'Phone Number' },
      { key: 'email',           label: 'Email Address',   type: 'email' },
      { key: 'gstin',           label: 'GSTIN' },
    ],
  },
  {
    title: 'Taxation & Charges',
    fields: [
      { key: 'gst_percentage',     label: 'GST Percentage',     type: 'number', endAdornment: '%' },
      { key: 'service_charge_pct', label: 'Service Charge',     type: 'number', endAdornment: '%' },
      { key: 'currency',           label: 'Currency Code' },
    ],
  },
  {
    title: 'Operations',
    fields: [
      { key: 'timezone',      label: 'Timezone' },
      { key: 'opening_time',  label: 'Opening Time', type: 'time' },
      { key: 'closing_time',  label: 'Closing Time',  type: 'time' },
    ],
  },
];

export default function SettingsPage() {
  const qc = useQueryClient();
  const [form, setForm]   = useState({});
  const [toast, setToast] = useState('');
  const [err, setErr]     = useState('');

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn:  settingsApi.get,
  });

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const saveMut = useMutation({
    mutationFn: settingsApi.update,
    onSuccess:  (updated) => {
      qc.setQueryData(['settings'], updated);
      setToast('Settings saved successfully');
      setErr('');
    },
    onError: (e) => setErr(e.response?.data?.error || 'Failed to save settings'),
  });

  const handleSave = (sectionFields) => {
    setErr('');
    const body = Object.fromEntries(sectionFields.map(f => [f.key, form[f.key] ?? '']));
    saveMut.mutate(body);
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader title="Restaurant Settings" subtitle="Configure your restaurant profile, tax rates, and operating hours" />

      {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}

      {SECTIONS.map((section) => (
        <Card key={section.title} sx={{ mb: 3 }}>
          <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="subtitle1" fontWeight={700}>{section.title}</Typography>
            <Button
              variant="contained"
              size="small"
              startIcon={saveMut.isPending ? <CircularProgress size={14} color="inherit" /> : <SaveIcon />}
              onClick={() => handleSave(section.fields)}
              disabled={saveMut.isPending}
            >
              Save
            </Button>
          </Box>
          <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
            <Grid container spacing={2.5}>
              {section.fields.map((field) => (
                <Grid item xs={12} sm={field.multiline ? 12 : 6} key={field.key}>
                  <TextField
                    label={field.label}
                    type={field.type || 'text'}
                    multiline={field.multiline}
                    rows={field.rows}
                    value={form[field.key] ?? ''}
                    onChange={(e) => setForm(f => ({ ...f, [field.key]: e.target.value }))}
                    required={field.required}
                    fullWidth
                    InputProps={field.endAdornment ? {
                      endAdornment: <InputAdornment position="end">{field.endAdornment}</InputAdornment>,
                    } : undefined}
                    InputLabelProps={field.type === 'time' ? { shrink: true } : undefined}
                  />
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>
      ))}

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3000}
        onClose={() => setToast('')}
        message={toast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Box>
  );
}
