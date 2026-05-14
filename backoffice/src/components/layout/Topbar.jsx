import { Box, IconButton, Typography, Chip } from '@mui/material';
import { useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import MenuIcon from '@mui/icons-material/Menu';

const ROUTE_LABELS = {
  '/dashboard':        { title: 'Revenue Dashboard',  subtitle: 'Real-time business analytics' },
  '/menu/categories':  { title: 'Categories',          subtitle: 'Manage menu categories' },
  '/menu/items':       { title: 'Menu Items',           subtitle: 'Manage your full menu' },
  '/menu/bulk-upload': { title: 'Bulk Upload',          subtitle: 'Import items from CSV' },
  '/integrations':     { title: 'Integrations',         subtitle: 'Third-party delivery platforms' },
};

export default function Topbar({ onMenuClick }) {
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
        gap: 1.5,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
        <IconButton
          edge="start"
          onClick={onMenuClick}
          sx={{ display: { xs: 'inline-flex', md: 'none' }, flexShrink: 0 }}
          aria-label="Open navigation"
        >
          <MenuIcon />
        </IconButton>
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2, fontSize: { xs: '0.95rem', sm: '1rem' } }}>
            {meta.title}
          </Typography>
          <Typography noWrap variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            {meta.subtitle}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Chip
          label={`Le Frais — ${today}`}
          size="small"
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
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
