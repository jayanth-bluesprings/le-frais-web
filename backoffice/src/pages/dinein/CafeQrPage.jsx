import { useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress,
  Divider, IconButton, Snackbar, Stack, Tooltip, Typography, alpha,
} from '@mui/material';
import {
  Download as DownloadIcon,
  QrCode2 as QrCodeIcon,
  Refresh as RefreshIcon,
  ContentCopy as CopyIcon,
  OpenInNew as OpenInNewIcon,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { dineinApi } from '../../api/dinein.js';
import PageHeader from '../../components/ui/PageHeader.jsx';

const GREEN_DARK  = '#0F2A1A';
const GREEN       = '#1E5C3A';
const CREAM       = '#F4F2EC';

export default function CafeQrPage() {
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });
  const [downloading, setDownloading] = useState(false);

  const showToast = (msg, severity = 'success') => setToast({ open: true, msg, severity });

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['cafe-qr'],
    queryFn: dineinApi.getCafeQr,
    staleTime: 5 * 60_000,
  });

  const handleCopyUrl = () => {
    if (!data?.url) return;
    navigator.clipboard.writeText(data.url)
      .then(() => showToast('URL copied to clipboard'))
      .catch(() => showToast('Failed to copy URL', 'error'));
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blobUrl = await dineinApi.downloadCafeQr();
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'le-frais-order-qr.svg';
      a.click();
      URL.revokeObjectURL(blobUrl);
      showToast('QR downloaded as SVG');
    } catch {
      showToast('Download failed', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Box>
      <PageHeader
        title="Café Entrance QR"
        subtitle="A single QR code for your café entrance — customers choose Dine In or Take Away after scanning"
      />

      {isError && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          Failed to load QR code. Check that the backend is running.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '360px 1fr' }, gap: 3 }}>
        {/* ── QR card ──────────────────────────────────────────────────────────── */}
        <Card sx={{ borderRadius: 3, border: '1.5px solid', borderColor: 'divider' }}>
          <Box sx={{
            p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center',
            bgcolor: GREEN_DARK,
            borderRadius: '12px 12px 0 0',
          }}>
            <Typography variant="h6" sx={{ color: CREAM, fontWeight: 800, mb: 0.5 }}>
              Le Frais
            </Typography>
            <Typography variant="caption" sx={{ color: alpha(CREAM, 0.6), mb: 2, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Scan to order
            </Typography>

            {/* QR image */}
            <Box sx={{
              width: 240, height: 240,
              bgcolor: '#fff',
              borderRadius: 2,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              p: 1,
            }}>
              {isLoading || isFetching ? (
                <CircularProgress size={40} />
              ) : data?.qrPng ? (
                <img
                  src={data.qrPng}
                  alt="Café entrance QR code"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <QrCodeIcon sx={{ fontSize: 80, color: '#ccc' }} />
              )}
            </Box>
          </Box>

          <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
            <Stack spacing={1.5}>
              <Button
                variant="contained"
                startIcon={downloading ? <CircularProgress size={14} color="inherit" /> : <DownloadIcon />}
                onClick={handleDownload}
                disabled={isLoading || !data || downloading}
                fullWidth
                sx={{
                  borderRadius: 2, fontWeight: 700,
                  bgcolor: GREEN, '&:hover': { bgcolor: '#1a4f32' },
                }}
              >
                Download SVG
              </Button>
              <Button
                variant="outlined"
                startIcon={isFetching ? <CircularProgress size={14} /> : <RefreshIcon />}
                onClick={() => refetch()}
                disabled={isFetching}
                fullWidth
                sx={{ borderRadius: 2, fontWeight: 700 }}
              >
                Refresh QR
              </Button>
            </Stack>
          </CardContent>
        </Card>

        {/* ── Info panel ───────────────────────────────────────────────────────── */}
        <Stack spacing={3}>
          {/* URL */}
          <Card sx={{ borderRadius: 3, border: '1.5px solid', borderColor: 'divider' }}>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" fontWeight={700}>QR Target URL</Typography>
            </Box>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              {isLoading ? (
                <CircularProgress size={20} />
              ) : (
                <Box sx={{
                  display: 'flex', alignItems: 'center', gap: 1,
                  p: 1.5, borderRadius: 2, bgcolor: 'action.hover',
                  border: '1px solid', borderColor: 'divider',
                }}>
                  <Typography
                    variant="body2"
                    sx={{ flex: 1, fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}
                  >
                    {data?.url || '—'}
                  </Typography>
                  <Tooltip title="Copy URL">
                    <IconButton size="small" onClick={handleCopyUrl} disabled={!data?.url}>
                      <CopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Open in new tab">
                    <IconButton
                      size="small"
                      component="a"
                      href={data?.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      disabled={!data?.url}
                    >
                      <OpenInNewIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* How it works */}
          <Card sx={{ borderRadius: 3, border: '1.5px solid', borderColor: 'divider' }}>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" fontWeight={700}>How It Works</Typography>
            </Box>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack spacing={2}>
                {[
                  { step: '1', title: 'Print & display', desc: 'Download the SVG and print it at the café entrance, counter, or on table tent cards.' },
                  { step: '2', title: 'Customer scans', desc: 'Any smartphone camera scans the QR and opens the ordering page.' },
                  { step: '3', title: 'Choose order mode', desc: 'Customer taps "Dine In" or "Take Away" to start their order.' },
                  { step: '4', title: 'Order flows in', desc: 'The order appears on the Live Orders screen just like any other order.' },
                ].map(({ step, title, desc }) => (
                  <Box key={step} sx={{ display: 'flex', gap: 1.5 }}>
                    <Box sx={{
                      width: 28, height: 28, borderRadius: '50%',
                      bgcolor: alpha(GREEN, 0.12), border: `1.5px solid ${alpha(GREEN, 0.3)}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Typography sx={{ fontSize: 12, fontWeight: 800, color: GREEN }}>{step}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="body2" fontWeight={700}>{title}</Typography>
                      <Typography variant="caption" color="text.secondary">{desc}</Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>

          {/* Tips */}
          <Alert severity="info" sx={{ borderRadius: 2.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 700 }}>Tip</Typography>
            <Typography variant="caption" display="block">
              This is a single universal QR — no table number needed. Use per-table QRs (from the Tables section) when you want the order to be tied to a specific table automatically.
            </Typography>
          </Alert>
        </Stack>
      </Box>

      <Divider sx={{ my: 4 }} />

      {/* SVG preview */}
      {data?.qrSvg && (
        <Box>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>SVG Preview</Typography>
          <Box sx={{
            p: 3, borderRadius: 3, border: '1.5px solid', borderColor: 'divider',
            bgcolor: 'background.paper',
            display: 'inline-block',
          }}>
            <Box
              dangerouslySetInnerHTML={{ __html: data.qrSvg }}
              sx={{ '& svg': { display: 'block', maxWidth: 300 } }}
            />
          </Box>
        </Box>
      )}

      <Snackbar
        open={toast.open}
        autoHideDuration={3500}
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
