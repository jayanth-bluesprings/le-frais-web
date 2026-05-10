import { useState, useEffect } from 'react';
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions,
  DialogContent, DialogTitle, Divider, IconButton, InputAdornment,
  Snackbar, Stack, Switch, Table, TableBody, TableCell, TableHead,
  TableRow, TextField, Tooltip, Typography, alpha, useTheme,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  ContentCopy as CopyIcon,
  Link as LinkIcon,
  PlayArrow as TestIcon,
  Refresh as SyncIcon,
  Settings as SettingsIcon,
  Visibility as ShowIcon,
  VisibilityOff as HideIcon,
  Cancel as DisconnectedIcon,
  History as HistoryIcon,
  TwoWheeler as DeliveryIcon,
  CurrencyRupee as RupeeIcon,
  Bolt as BoltIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { integrationsApi } from '../../api/integrations';
import PageHeader from '../../components/ui/PageHeader.jsx';

// ── Platform metadata ─────────────────────────────────────────────────────────

const PLATFORM_META = {
  swiggy:   { color: '#FC8019', bg: '#FFF7F0', abbr: 'SW', label: 'Swiggy',    live: true  },
  zomato:   { color: '#E23744', bg: '#FFF0F1', abbr: 'ZO', label: 'Zomato',    live: true  },
  ubereats: { color: '#06C167', bg: '#F0FDF4', abbr: 'UE', label: 'Uber Eats', live: false },
  magicpin: { color: '#7C3AED', bg: '#F5F3FF', abbr: 'MP', label: 'MagicPin',  live: false },
};

const COMING_SOON = [
  { abbr: 'DN', label: 'Dunzo',       color: '#00D37F', bg: '#F0FDF4', desc: 'Hyperlocal delivery platform.' },
  { abbr: 'EE', label: 'EatEasy',     color: '#E74C3C', bg: '#FFF0EE', desc: 'Order aggregation & menu sync.' },
  { abbr: 'DL', label: 'Deliveroo',   color: '#00CCBC', bg: '#F0FFFD', desc: 'European expansion ready.' },
  { abbr: 'GF', label: 'Google Food', color: '#4285F4', bg: '#F0F4FF', desc: 'Google Food Ordering.' },
  { abbr: 'WA', label: 'WhatsApp',    color: '#25D366', bg: '#F0FDF4', desc: 'WhatsApp Business ordering.' },
  { abbr: 'TB', label: 'Talabat',     color: '#FF6B00', bg: '#FFF3E0', desc: 'GCC region delivery.' },
];

// ── Mini helpers ──────────────────────────────────────────────────────────────

function PlatformAvatar({ meta, size = 48 }) {
  return (
    <Box sx={{
      width: size, height: size, borderRadius: `${size * 0.25}px`,
      bgcolor: meta.bg, border: `1.5px solid ${meta.color}33`,
      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    }}>
      <Typography sx={{ fontWeight: 800, color: meta.color, fontSize: size * 0.3, lineHeight: 1 }}>
        {meta.abbr}
      </Typography>
    </Box>
  );
}

function StatPill({ icon, label, value, color }) {
  const theme = useTheme();
  return (
    <Box sx={{
      display: 'flex', alignItems: 'center', gap: 0.75,
      px: 1.5, py: 0.75, borderRadius: 2,
      bgcolor: alpha(theme.palette[color]?.main || '#000', 0.06),
      border: `1px solid ${alpha(theme.palette[color]?.main || '#000', 0.15)}`,
    }}>
      {icon}
      <Box>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', lineHeight: 1.1, fontSize: 10 }}>
          {label}
        </Typography>
        <Typography sx={{ fontWeight: 900, fontSize: 13, color: `${color}.dark`, lineHeight: 1.2 }}>
          {value}
        </Typography>
      </Box>
    </Box>
  );
}

// ── Configure dialog ──────────────────────────────────────────────────────────

function ConfigureDialog({ open, onClose, integration, onSave }) {
  const meta = PLATFORM_META[integration?.platform] || {};
  const [form, setForm] = useState({ is_enabled: false, api_key: '', webhook_secret: '', restaurant_id: '' });
  const [show, setShow] = useState({ api: false, secret: false });
  const [copied, setCopied] = useState(false);

  // Sync form from integration whenever the selected integration changes.
  useEffect(() => {
    if (integration) {
      setForm({
        is_enabled:     integration.is_enabled,
        api_key:        '',
        webhook_secret: '',
        restaurant_id:  integration.restaurant_id || '',
      });
      setShow({ api: false, secret: false });
    }
  }, [integration]);

  const handleOpen = () => {
    if (integration) {
      setForm({ is_enabled: integration.is_enabled, api_key: '', webhook_secret: '', restaurant_id: integration.restaurant_id || '' });
      setShow({ api: false, secret: false });
    }
  };

  const copy = (text) => {
    navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  if (!integration) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth
      TransitionProps={{ onEnter: handleOpen }}
      PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <PlatformAvatar meta={meta} size={40} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
              Configure {meta.label}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Set API credentials to enable live order sync
            </Typography>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 2.5 }}>
        {/* Enable toggle */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          p: 2, borderRadius: 2, border: '1.5px solid', borderColor: 'divider' }}>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>Enable Integration</Typography>
            <Typography variant="caption" color="text.secondary">
              When enabled, incoming webhook orders will be accepted
            </Typography>
          </Box>
          <Switch
            checked={Boolean(form.is_enabled)}
            onChange={(e) => setForm((f) => ({ ...f, is_enabled: e.target.checked }))}
            color="success"
          />
        </Box>

        {/* Webhook URL */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mb: 0.75, display: 'block' }}>
            WEBHOOK URL — paste this in your {meta.label} Partner Portal
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <TextField
              value={integration.webhook_url || ''}
              size="small"
              fullWidth
              InputProps={{ readOnly: true, sx: { fontFamily: 'monospace', fontSize: 12, bgcolor: 'action.hover' } }}
            />
            <Tooltip title={copied ? 'Copied!' : 'Copy URL'}>
              <IconButton size="small" onClick={() => copy(integration.webhook_url)} color={copied ? 'success' : 'default'}>
                <CopyIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* API Key */}
        <TextField
          label="API Key"
          placeholder={integration.api_key ? 'Leave blank to keep existing key' : 'Enter API key from partner portal'}
          value={form.api_key}
          onChange={(e) => setForm((f) => ({ ...f, api_key: e.target.value }))}
          type={show.api ? 'text' : 'password'}
          fullWidth size="small"
          helperText={integration.api_key ? `Current: ${integration.api_key}` : 'Get this from your partner portal'}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setShow((s) => ({ ...s, api: !s.api }))}>
                  {show.api ? <HideIcon fontSize="small" /> : <ShowIcon fontSize="small" />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        {/* Webhook Secret */}
        <TextField
          label="Webhook Secret"
          placeholder={integration.webhook_secret ? 'Leave blank to keep existing secret' : 'Enter webhook secret for HMAC verification'}
          value={form.webhook_secret}
          onChange={(e) => setForm((f) => ({ ...f, webhook_secret: e.target.value }))}
          type={show.secret ? 'text' : 'password'}
          fullWidth size="small"
          helperText={integration.webhook_secret ? `Current: ${integration.webhook_secret}` : 'Used to verify incoming webhook signatures'}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setShow((s) => ({ ...s, secret: !s.secret }))}>
                  {show.secret ? <HideIcon fontSize="small" /> : <ShowIcon fontSize="small" />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        {/* Restaurant ID */}
        <TextField
          label={`Restaurant ID on ${meta.label}`}
          placeholder="e.g. 12345678"
          value={form.restaurant_id}
          onChange={(e) => setForm((f) => ({ ...f, restaurant_id: e.target.value }))}
          fullWidth size="small"
          helperText="Your restaurant's unique ID on the delivery platform"
        />

        <Alert severity="info" sx={{ borderRadius: 2 }}>
          <Typography variant="caption" sx={{ fontWeight: 600 }}>How to get credentials</Typography>
          <Typography variant="caption" display="block" color="text.secondary">
            Log into your {meta.label} Partner Portal → Settings → API & Webhooks → copy the API Key and Webhook Secret, then paste the Webhook URL above.
          </Typography>
        </Alert>
      </DialogContent>

      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button onClick={onClose} variant="outlined" sx={{ borderRadius: 2 }}>Cancel</Button>
        <Button
          onClick={() => onSave(integration.platform, form)}
          variant="contained"
          sx={{ borderRadius: 2, fontWeight: 700 }}
        >
          Save Configuration
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ── Live platform card ────────────────────────────────────────────────────────

function LivePlatformCard({ integration, onConfigure, onTest, onSync, testLoading, syncLoading }) {
  const meta      = PLATFORM_META[integration.platform] || {};
  const connected = integration.is_enabled && Boolean(integration.api_key);
  const theme     = useTheme();
  const s         = integration.stats || {};

  return (
    <Box sx={{
      borderRadius: 3, border: '1.5px solid',
      borderColor: connected ? alpha(meta.color, 0.35) : 'divider',
      bgcolor: 'background.paper',
      overflow: 'hidden',
      transition: 'box-shadow 0.2s',
      '&:hover': { boxShadow: `0 8px 28px -8px ${alpha(meta.color, 0.22)}` },
    }}>
      {/* Coloured top bar */}
      <Box sx={{ height: 4, bgcolor: connected ? meta.color : alpha(meta.color, 0.25) }} />

      <Box sx={{ p: 2.5 }}>
        {/* Header row */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <PlatformAvatar meta={meta} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.1 }}>{meta.label}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                {integration.restaurant_id ? `ID: ${integration.restaurant_id}` : 'Restaurant ID not set'}
              </Typography>
            </Box>
          </Box>
          <Chip
            size="small"
            label={connected ? 'Connected' : integration.is_enabled ? 'Enabled (no key)' : 'Not Connected'}
            icon={connected
              ? <CheckCircleIcon sx={{ fontSize: '13px !important' }} />
              : <DisconnectedIcon sx={{ fontSize: '13px !important' }} />}
            sx={{
              fontWeight: 700, fontSize: 11,
              bgcolor: connected ? alpha('#16A34A', 0.1) : alpha(theme.palette.warning.main, 0.1),
              color:   connected ? '#16A34A' : theme.palette.warning.dark,
              border: `1px solid ${connected ? '#BBF7D0' : alpha(theme.palette.warning.main, 0.3)}`,
            }}
          />
        </Box>

        {/* Stats row */}
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
          <StatPill
            icon={<DeliveryIcon sx={{ fontSize: 14, color: 'primary.main' }} />}
            label="Today's orders" value={s.today_orders ?? 0} color="primary"
          />
          <StatPill
            icon={<RupeeIcon sx={{ fontSize: 14, color: 'success.main' }} />}
            label="Today's revenue" value={`₹${(s.today_revenue ?? 0).toLocaleString('en-IN')}`} color="success"
          />
          <StatPill
            icon={<BoltIcon sx={{ fontSize: 14, color: 'warning.main' }} />}
            label="This week" value={`${s.week_orders ?? 0} orders`} color="warning"
          />
        </Stack>

        {/* Last sync */}
        {integration.last_sync && (
          <Box sx={{ mb: 2, px: 1.5, py: 1, borderRadius: 1.5, bgcolor: 'action.hover' }}>
            <Typography variant="caption" color="text.secondary">
              Last menu sync: <strong>{format(new Date(integration.last_sync.created_at), 'dd MMM, hh:mm a')}</strong>
              {' — '}{integration.last_sync.items_synced} items
              {' '}
              <Chip label={integration.last_sync.status} size="small"
                color={integration.last_sync.status === 'success' ? 'success' : 'default'}
                sx={{ height: 16, fontSize: 9, fontWeight: 700, '& .MuiChip-label': { px: '4px' } }} />
            </Typography>
          </Box>
        )}

        <Divider sx={{ mb: 2 }} />

        {/* Action buttons */}
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button
            variant="outlined" size="small" startIcon={<SettingsIcon sx={{ fontSize: 14 }} />}
            onClick={() => onConfigure(integration)}
            sx={{ borderRadius: 2, fontWeight: 700, fontSize: 12 }}
          >
            Configure
          </Button>
          <Button
            variant="outlined" size="small" color="secondary"
            startIcon={testLoading ? <CircularProgress size={12} /> : <TestIcon sx={{ fontSize: 14 }} />}
            disabled={testLoading}
            onClick={() => onTest(integration.platform)}
            sx={{ borderRadius: 2, fontWeight: 700, fontSize: 12 }}
          >
            Test Order
          </Button>
          <Button
            variant="outlined" size="small" color="info"
            startIcon={syncLoading ? <CircularProgress size={12} /> : <SyncIcon sx={{ fontSize: 14 }} />}
            disabled={syncLoading}
            onClick={() => onSync(integration.platform)}
            sx={{ borderRadius: 2, fontWeight: 700, fontSize: 12 }}
          >
            Sync Menu
          </Button>
          <Tooltip title="Open partner portal">
            <IconButton size="small" component="a"
              href={integration.platform === 'swiggy'
                ? 'https://partner.swiggy.com'
                : 'https://www.zomato.com/restaurant/login'}
              target="_blank" rel="noopener noreferrer"
              sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}>
              <LinkIcon sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Box>
  );
}

// ── Coming-soon card ──────────────────────────────────────────────────────────

function ComingSoonCard({ p }) {
  return (
    <Box sx={{
      borderRadius: 3, border: '1.5px dashed', borderColor: 'divider',
      p: 2.5, display: 'flex', alignItems: 'flex-start', gap: 1.5,
      opacity: 0.7,
      transition: 'opacity 0.2s',
      '&:hover': { opacity: 1 },
    }}>
      <Box sx={{
        width: 40, height: 40, borderRadius: 2, bgcolor: p.bg,
        border: `1px solid ${p.color}22`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Typography sx={{ fontWeight: 800, color: p.color, fontSize: 13 }}>{p.abbr}</Typography>
      </Box>
      <Box sx={{ flex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.4 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>{p.label}</Typography>
          <Chip label="Soon" size="small"
            sx={{ height: 16, fontSize: 9, fontWeight: 700, bgcolor: 'action.selected',
              color: 'text.secondary', '& .MuiChip-label': { px: '5px' } }} />
        </Box>
        <Typography variant="caption" color="text.secondary">{p.desc}</Typography>
      </Box>
    </Box>
  );
}

// ── Sync log table ────────────────────────────────────────────────────────────

function SyncLogTable({ logs }) {
  if (!logs?.length) return (
    <Box sx={{ py: 4, textAlign: 'center' }}>
      <HistoryIcon sx={{ fontSize: 36, color: 'text.disabled', mb: 1 }} />
      <Typography color="text.secondary" variant="body2">No sync history yet. Try syncing a menu.</Typography>
    </Box>
  );

  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          {['Platform', 'Type', 'Status', 'Items', 'Message', 'Time'].map((h) => (
            <TableCell key={h} sx={{ fontWeight: 700, fontSize: 11, color: 'text.secondary' }}>{h}</TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {logs.map((row) => (
          <TableRow key={row.id} hover>
            <TableCell>
              <Chip label={(PLATFORM_META[row.platform]?.label || row.platform)}
                size="small"
                sx={{
                  fontWeight: 700, fontSize: 10, height: 20,
                  bgcolor: alpha(PLATFORM_META[row.platform]?.color || '#000', 0.1),
                  color: PLATFORM_META[row.platform]?.color || 'text.primary',
                  '& .MuiChip-label': { px: '6px' },
                }} />
            </TableCell>
            <TableCell sx={{ fontSize: 12, textTransform: 'capitalize' }}>{row.sync_type}</TableCell>
            <TableCell>
              <Chip label={row.status} size="small"
                color={row.status === 'success' ? 'success' : row.status === 'simulated' ? 'default' : 'error'}
                sx={{ fontWeight: 700, height: 18, fontSize: 10 }} />
            </TableCell>
            <TableCell sx={{ fontSize: 12, fontWeight: 700 }}>{row.items_synced}</TableCell>
            <TableCell sx={{ fontSize: 11, color: 'text.secondary', maxWidth: 240 }}>
              <Typography noWrap variant="caption">{row.message || '—'}</Typography>
            </TableCell>
            <TableCell sx={{ fontSize: 11, color: 'text.secondary', whiteSpace: 'nowrap' }}>
              {format(new Date(row.created_at), 'dd MMM, hh:mm a')}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function IntegrationsPage() {
  const qc    = useQueryClient();
  const theme = useTheme();

  const [configTarget, setConfigTarget]   = useState(null);
  const [toast, setToast]                 = useState({ open: false, msg: '', severity: 'success' });
  const [testingPlatform, setTesting]     = useState(null);
  const [syncingPlatform, setSyncing]     = useState(null);

  const showToast = (msg, severity = 'success') => setToast({ open: true, msg, severity });

  const { data: integrations = [], isLoading } = useQuery({
    queryKey: ['integrations'],
    queryFn:  integrationsApi.list,
    staleTime: 30_000,
  });

  const { data: syncLogs = [] } = useQuery({
    queryKey: ['integrations-sync-log'],
    queryFn:  () => integrationsApi.syncLog(),
    staleTime: 15_000,
  });

  const saveMutation = useMutation({
    mutationFn: ({ platform, body }) => integrationsApi.update(platform, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['integrations'] });
      setConfigTarget(null);
      showToast('Configuration saved successfully');
    },
    onError: () => showToast('Failed to save configuration', 'error'),
  });

  const handleTest = async (platform) => {
    setTesting(platform);
    try {
      const result = await integrationsApi.testOrder(platform);
      showToast(`Test order created! ID: ${result.orderId?.slice(0, 8)}… — check Live Orders`);
    } catch {
      showToast('Failed to create test order', 'error');
    } finally {
      setTesting(null);
    }
  };

  const handleSync = async (platform) => {
    setSyncing(platform);
    try {
      const result = await integrationsApi.syncMenu(platform);
      qc.invalidateQueries({ queryKey: ['integrations-sync-log'] });
      qc.invalidateQueries({ queryKey: ['integrations'] });
      showToast(`Menu synced — ${result.items_synced} items (${result.status})`);
    } catch {
      showToast('Failed to sync menu', 'error');
    } finally {
      setSyncing(null);
    }
  };

  const liveIntegrations  = integrations.filter((i) => PLATFORM_META[i.platform]?.live);
  const totalConnected    = liveIntegrations.filter((i) => i.is_enabled && i.api_key).length;
  const todayAggOrders    = liveIntegrations.reduce((s, i) => s + (i.stats?.today_orders || 0), 0);
  const todayAggRevenue   = liveIntegrations.reduce((s, i) => s + (i.stats?.today_revenue || 0), 0);

  return (
    <Box>
      <PageHeader
        title="Third-Party Integrations"
        subtitle="Connect Le Frais with Swiggy, Zomato, and other delivery platforms"
      />

      {/* ── Summary chips ──────────────────────────────────────────────────── */}
      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 3 }}>
        <Chip
          icon={<CheckCircleIcon sx={{ fontSize: '14px !important', color: '#16A34A !important' }} />}
          label={`${totalConnected} platform${totalConnected !== 1 ? 's' : ''} connected`}
          sx={{ fontWeight: 700, bgcolor: alpha('#16A34A', 0.1), color: '#16A34A', border: '1px solid #BBF7D0' }}
        />
        <Chip
          icon={<DeliveryIcon sx={{ fontSize: '14px !important' }} />}
          label={`${todayAggOrders} aggregator orders today`}
          variant="outlined" sx={{ fontWeight: 700 }}
        />
        <Chip
          icon={<RupeeIcon sx={{ fontSize: '14px !important' }} />}
          label={`₹${todayAggRevenue.toLocaleString('en-IN')} via platforms today`}
          variant="outlined" sx={{ fontWeight: 700 }}
        />
      </Stack>

      {/* ── How it works banner ────────────────────────────────────────────── */}
      <Alert severity="info" sx={{ mb: 3, borderRadius: 2.5 }}>
        <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>How aggregator integration works</Typography>
        <Typography variant="body2" color="text.secondary">
          1. Configure your API key &amp; webhook secret below.{'  '}
          2. Paste the Webhook URL into your Swiggy / Zomato Partner Portal.{'  '}
          3. Orders placed on those apps appear here automatically and route to the Kitchen Display.{'  '}
          4. Use <strong>Sync Menu</strong> to push your current menu to the platform.
        </Typography>
      </Alert>

      {/* ── Live platforms ─────────────────────────────────────────────────── */}
      <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Food Delivery Platforms</Typography>
        <Divider sx={{ flex: 1 }} />
      </Box>

      {isLoading ? (
        <Box sx={{ py: 6, textAlign: 'center' }}><CircularProgress /></Box>
      ) : (
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2.5, mb: 4,
        }}>
          {liveIntegrations.map((intg) => (
            <LivePlatformCard
              key={intg.platform}
              integration={intg}
              onConfigure={setConfigTarget}
              onTest={handleTest}
              onSync={handleSync}
              testLoading={testingPlatform === intg.platform}
              syncLoading={syncingPlatform === intg.platform}
            />
          ))}
        </Box>
      )}

      {/* ── Coming soon ────────────────────────────────────────────────────── */}
      <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Coming Soon</Typography>
        <Divider sx={{ flex: 1 }} />
      </Box>
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '1fr 1fr 1fr' },
        gap: 2, mb: 4,
      }}>
        {COMING_SOON.map((p) => <ComingSoonCard key={p.label} p={p} />)}
      </Box>

      {/* ── Sync history ───────────────────────────────────────────────────── */}
      <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <HistoryIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Menu Sync History</Typography>
        <Divider sx={{ flex: 1 }} />
        <Button size="small" variant="outlined" sx={{ borderRadius: 2, fontWeight: 700 }}
          onClick={() => qc.invalidateQueries({ queryKey: ['integrations-sync-log'] })}>
          Refresh
        </Button>
      </Box>
      <Box sx={{ borderRadius: 3, border: '1.5px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <SyncLogTable logs={syncLogs} />
      </Box>

      {/* ── Custom integration CTA ─────────────────────────────────────────── */}
      <Box sx={{
        mt: 4, p: 3, borderRadius: 3,
        bgcolor: '#0F172A', color: '#fff',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2,
      }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#fff', mb: 0.5 }}>
            Need a custom integration?
          </Typography>
          <Typography variant="body2" sx={{ color: '#94A3B8', maxWidth: 480 }}>
            Have a specific platform in mind? We can build custom webhooks, POS bridges, or third-party middleware connections.
          </Typography>
        </Box>
        <Button variant="outlined" endIcon={<LinkIcon />}
          sx={{ borderColor: '#334155', color: '#94A3B8', borderRadius: 2, fontWeight: 700,
            '&:hover': { borderColor: '#16A34A', color: '#16A34A' } }}>
          Contact Support
        </Button>
      </Box>

      {/* ── Configure dialog ───────────────────────────────────────────────── */}
      <ConfigureDialog
        open={Boolean(configTarget)}
        integration={configTarget}
        onClose={() => setConfigTarget(null)}
        onSave={(platform, body) => saveMutation.mutate({ platform, body })}
      />

      {/* ── Toast ──────────────────────────────────────────────────────────── */}
      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={toast.severity}
          onClose={() => setToast((t) => ({ ...t, open: false }))}
          sx={{ borderRadius: 2.5, fontWeight: 600 }}
        >
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
