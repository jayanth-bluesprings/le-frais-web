import { useState, useRef } from 'react';
import { Box, Typography, CircularProgress, IconButton, Tooltip } from '@mui/material';
import { CloudUpload as UploadIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { uploadsApi } from '../../api/uploads.js';

export default function ImageUpload({ value, onChange, label = 'Upload Image' }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef();

  const handleFile = async (file) => {
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const { url } = await uploadsApi.uploadImage(file);
      onChange(url);
    } catch (e) {
      setError(e.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <Box>
      {value ? (
        <Box sx={{ position: 'relative', display: 'inline-block' }}>
          <Box
            component="img"
            src={value}
            alt="preview"
            sx={{
              width: 120, height: 120, objectFit: 'cover',
              borderRadius: '10px', border: '1px solid', borderColor: 'divider',
            }}
          />
          <Tooltip title="Remove image">
            <IconButton
              size="small"
              onClick={() => onChange('')}
              sx={{
                position: 'absolute', top: -8, right: -8,
                bgcolor: 'error.main', color: '#fff',
                '&:hover': { bgcolor: 'error.dark' },
                width: 22, height: 22,
              }}
            >
              <DeleteIcon sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>
          <Box
            component="button"
            type="button"
            onClick={() => inputRef.current?.click()}
            sx={{
              position: 'absolute', bottom: 4, right: 4,
              bgcolor: 'rgba(0,0,0,0.55)', color: '#fff',
              border: 'none', borderRadius: '6px',
              px: 1, py: 0.3, fontSize: '0.65rem', fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Change
          </Box>
        </Box>
      ) : (
        <Box
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          sx={{
            width: 120, height: 120,
            border: '2px dashed',
            borderColor: error ? 'error.main' : 'divider',
            borderRadius: '10px',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', gap: 0.5,
            bgcolor: '#F8FAFC',
            transition: 'all 0.2s',
            '&:hover': { borderColor: 'primary.main', bgcolor: '#F0FDF4' },
          }}
        >
          {uploading ? (
            <CircularProgress size={24} color="primary" />
          ) : (
            <>
              <UploadIcon sx={{ color: 'text.secondary', fontSize: 28 }} />
              <Typography variant="caption" color="text.secondary" align="center" sx={{ px: 0.5 }}>
                {label}
              </Typography>
            </>
          )}
        </Box>
      )}
      {error && (
        <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.5 }}>
          {error}
        </Typography>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFile(e.target.files[0])}
      />
    </Box>
  );
}
