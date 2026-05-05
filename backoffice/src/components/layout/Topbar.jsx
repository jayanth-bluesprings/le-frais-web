import { Box, Typography, Chip } from '@mui/material';
import { useLocation } from 'react-router-dom';
import { format } from 'date-fns';

const ROUTE_LABELS = {
  '/dashboard':        { title: 'Revenue Dashboard',  subtitle: 'Real-time business analytics' },
  '/menu/categories':  { title: 'Categories',          subtitle: 'Manage menu categories' },
  '/menu/items':       { title: 'Menu Items',           subtitle: 'Manage your full menu' },
  '/menu/bulk-upload': { title: 'Bulk Upload',          subtitle: 'Import items from CSV' },
  '/integrations':     { title: 'Integrations',         subtitle: 'Third-party delivery platforms' },
};

export default function Topbar() {
  const { pathname } = useLocation();
  const meta = ROUTE_LABELS[pathname] || { title: 'Backoffice', subtitle: '' };
  const today = format(new Date(), 'EEE, dd MMM yyyy');

  return (
    <Box
      sx={{
        height: 64,
        px: { xs: 2, sm: 3 },
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}
    >
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2, fontSize: '1rem' }}>
          {meta.title}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {meta.subtitle}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Chip
          label={`Le Frais — ${today}`}
          size="small"
          sx={{
            bgcolor: '#F0FDF4',
            color: '#16A34A',
            fontWeight: 600,
            fontSize: '0.75rem',
            border: '1px solid #BBF7D0',
          }}
        />
      </Box>
    </Box>
  );
}
