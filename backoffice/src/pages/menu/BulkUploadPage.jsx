import { useState, useCallback, useRef } from 'react';
import {
  Box, Card, CardContent, Typography, Button, Alert, LinearProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Chip, Divider, Link,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  CheckCircle as OkIcon,
  Error as ErrIcon,
  Download as DownloadIcon,
  InsertDriveFile as FileIcon,
} from '@mui/icons-material';
import { useMutation } from '@tanstack/react-query';
import { itemsApi } from '../../api/items.js';
import PageHeader from '../../components/ui/PageHeader.jsx';

const TEMPLATE_HEADERS = ['name', 'category', 'price', 'is_veg', 'description', 'daily_limit', 'image_url'];
const TEMPLATE_EXAMPLE = ['French Fries', 'Appetizer', '80', 'true', 'Crispy golden fries', '10', ''];

function downloadTemplate() {
  const csv = [TEMPLATE_HEADERS.join(','), TEMPLATE_EXAMPLE.join(',')].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'le-frais-menu-template.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim());
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? '']));
  }).filter((r) => r.name);
}

export default function BulkUploadPage() {
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState(null);
  const [result, setResult] = useState(null);
  const inputRef = useRef();

  const mutation = useMutation({
    mutationFn: (items) => itemsApi.bulkImport(items),
    onSuccess: (data) => setResult(data),
  });

  const handleFile = (f) => {
    if (!f) return;
    if (!f.name.endsWith('.csv')) {
      alert('Please upload a CSV file');
      return;
    }
    setFile(f);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => setParsed(parseCSV(e.target.result));
    reader.readAsText(f);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  }, []);

  const handleImport = () => {
    if (!parsed?.length) return;
    mutation.mutate(parsed);
  };

  const reset = () => { setFile(null); setParsed(null); setResult(null); };

  return (
    <Box>
      <PageHeader
        title="Bulk Upload"
        subtitle="Import multiple menu items at once using a CSV file"
        action={
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={downloadTemplate}>
            Download Template
          </Button>
        }
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5, mb: 2.5 }}>
        {/* Instructions card */}
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>How it works</Typography>
            {[
              'Download the CSV template using the button above.',
              'Fill in your menu items — one item per row.',
              'Upload the completed CSV file.',
              'Review the preview, then click "Import Items".',
            ].map((step, i) => (
              <Box key={i} sx={{ display: 'flex', gap: 1.5, mb: 1.25 }}>
                <Box
                  sx={{
                    width: 22, height: 22, borderRadius: '50%',
                    bgcolor: '#16A34A', color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, fontSize: '0.72rem', fontWeight: 700,
                  }}
                >
                  {i + 1}
                </Box>
                <Typography variant="body2" color="text.secondary">{step}</Typography>
              </Box>
            ))}

            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" sx={{ mb: 1 }}>CSV Columns</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {TEMPLATE_HEADERS.map((h) => (
                <Chip
                  key={h}
                  label={h}
                  size="small"
                  sx={{ fontFamily: 'monospace', fontSize: '0.72rem', bgcolor: '#F1F5F9' }}
                />
              ))}
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              * <strong>name</strong> and <strong>price</strong> are required. Other fields are optional.
            </Typography>
          </CardContent>
        </Card>

        {/* Upload zone */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Box
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                sx={{
                  border: `2px dashed ${dragOver ? '#16A34A' : '#E2E8F0'}`,
                  borderRadius: '12px',
                  p: 4,
                  textAlign: 'center',
                  cursor: 'pointer',
                  bgcolor: dragOver ? '#F0FDF4' : '#F8FAFC',
                  transition: 'all 0.2s',
                  '&:hover': { borderColor: '#16A34A', bgcolor: '#F0FDF4' },
                }}
              >
                {file ? (
                  <>
                    <FileIcon sx={{ fontSize: 48, color: '#16A34A', mb: 1 }} />
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{file.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {parsed?.length ?? 0} items parsed
                    </Typography>
                  </>
                ) : (
                  <>
                    <UploadIcon sx={{ fontSize: 48, color: '#94A3B8', mb: 1 }} />
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      Drop your CSV file here
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      or click to browse
                    </Typography>
                  </>
                )}
              </Box>
              <input
                ref={inputRef}
                type="file"
                accept=".csv"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e.target.files[0])}
              />

              {file && (
                <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={handleImport}
                    disabled={!parsed?.length || mutation.isPending}
                  >
                    {mutation.isPending ? 'Importing…' : `Import ${parsed?.length} Items`}
                  </Button>
                  <Button variant="outlined" color="inherit" onClick={reset}>Reset</Button>
                </Box>
              )}
              {mutation.isPending && <LinearProgress sx={{ mt: 1.5, borderRadius: 4 }} />}
            </CardContent>
          </Card>

          {/* Result */}
          {result && (
            <Alert
              severity={result.failed?.length ? 'warning' : 'success'}
              icon={result.failed?.length ? <ErrIcon /> : <OkIcon />}
              sx={{ borderRadius: '10px' }}
            >
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                ✓ {result.imported} items imported successfully
              </Typography>
              {result.failed?.length > 0 && (
                <Typography variant="caption" color="text.secondary">
                  {result.failed.length} items failed — check the details below.
                </Typography>
              )}
            </Alert>
          )}
        </Box>
      </Box>

      {/* Preview table */}
      {parsed?.length > 0 && !result && (
        <Card>
          <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Preview ({parsed.length} items)
            </Typography>
          </Box>
          <TableContainer sx={{ maxHeight: 360 }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  {TEMPLATE_HEADERS.map((h) => <TableCell key={h}>{h}</TableCell>)}
                </TableRow>
              </TableHead>
              <TableBody>
                {parsed.slice(0, 50).map((row, i) => (
                  <TableRow key={i}>
                    {TEMPLATE_HEADERS.map((h) => (
                      <TableCell key={h}>
                        <Typography variant="caption">{row[h] || '—'}</Typography>
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {parsed.length > 50 && (
            <Box sx={{ px: 2.5, py: 1.5, bgcolor: '#F8FAFC', borderTop: '1px solid #E2E8F0' }}>
              <Typography variant="caption" color="text.secondary">
                Showing first 50 of {parsed.length} items. All will be imported.
              </Typography>
            </Box>
          )}
        </Card>
      )}

      {/* Failed rows */}
      {result?.failed?.length > 0 && (
        <Card sx={{ mt: 2.5 }}>
          <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'error.main' }}>
              Failed Rows ({result.failed.length})
            </Typography>
          </Box>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Item Name</TableCell>
                  <TableCell>Reason</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {result.failed.map((f, i) => (
                  <TableRow key={i}>
                    <TableCell>{f.name}</TableCell>
                    <TableCell sx={{ color: 'error.main' }}>{f.reason}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </Box>
  );
}
