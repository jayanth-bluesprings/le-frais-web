import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  AppBar,
  Badge,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
  alpha,
} from '@mui/material'
import HomeRoundedIcon from '@mui/icons-material/HomeRounded'
import RestaurantMenuRoundedIcon from '@mui/icons-material/RestaurantMenuRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded'
import WifiRoundedIcon from '@mui/icons-material/WifiRounded'
import PublicRoundedIcon from '@mui/icons-material/PublicRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import { ErrorBoundary } from './ErrorBoundary.jsx'

const navItems = [
  { key: 'dashboard', label: 'Dashboard', icon: <HomeRoundedIcon />, to: '/dashboard' },
  { key: 'pos', label: 'POS', icon: <RestaurantMenuRoundedIcon />, to: '/pos' },
  { key: 'bills', label: 'Bills', icon: <ReceiptLongRoundedIcon />, to: '/bills' },
  { key: 'online', label: 'Online', icon: <PublicRoundedIcon />, to: '/online-orders' },
  { key: 'reports', label: 'Reports', icon: <AssessmentRoundedIcon />, to: '/reports' },
  { key: 'ops', label: 'Operations', icon: <SettingsRoundedIcon />, to: '/operations' },
]

function isActivePath(current, to) {
  return current === to || current.startsWith(to + '/')
}

export function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const theme = useTheme()

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Desktop Sidebar */}
      <Box
        component="aside"
        sx={{
          width: 90,
          p: 1.5,
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          gap: 1.5,
          borderRight: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          position: 'sticky',
          top: 0,
          height: '100vh',
        }}
      >
        <Box sx={{ px: 1, py: 1, display: 'flex', justifyContent: 'center' }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 4,
              bgcolor: 'primary.main',
              display: 'grid',
              placeItems: 'center',
              boxShadow: `0 8px 16px -4px ${alpha(theme.palette.primary.main, 0.4)}`,
              color: '#fff',
            }}
          >
            <RestaurantMenuRoundedIcon fontSize="medium" />
          </Box>
        </Box>
        
        <Divider sx={{ my: 1, borderStyle: 'dashed' }} />
        
        <List sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {navItems.map((item) => {
            const selected = isActivePath(location.pathname, item.to)
            return (
              <Tooltip key={item.key} title={item.label} placement="right">
                <ListItemButton
                  selected={selected}
                  onClick={() => navigate(item.to)}
                  sx={{
                    justifyContent: 'center',
                    minHeight: 56,
                    borderRadius: 4,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&.Mui-selected': {
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText',
                      boxShadow: `0 8px 16px -4px ${alpha(theme.palette.primary.main, 0.3)}`,
                      '& .MuiListItemIcon-root': { color: 'inherit', transform: 'scale(1.1)' },
                      '&:hover': { bgcolor: 'primary.dark' },
                    },
                    '&:hover:not(.Mui-selected)': {
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      '& .MuiListItemIcon-root': { color: 'primary.main' },
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 'auto', color: 'text.secondary', transition: 'inherit' }}>
                    {item.icon}
                  </ListItemIcon>
                </ListItemButton>
              </Tooltip>
            )
          })}
        </List>
        
        <Box sx={{ flex: 1 }} />
        
        <Divider sx={{ my: 1, borderStyle: 'dashed' }} />
        
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Tooltip title="Operations">
            <IconButton 
              onClick={() => navigate('/operations')}
              sx={{ 
                width: 52, 
                height: 52, 
                borderRadius: 4,
                '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.08), color: 'primary.main' }
              }}
            >
              <SettingsRoundedIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Main Content Area */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppBar position="sticky" elevation={0}>
          <Toolbar sx={{ gap: 2, px: { xs: 2, md: 4 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Typography 
                variant="h5" 
                sx={{ 
                  fontWeight: 900, 
                  letterSpacing: '-0.04em',
                  background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                PulsePOS
              </Typography>
            </Box>
            
            <Box sx={{ flex: 1 }} />

            <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 2.5 }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  px: 2,
                  py: 1,
                  borderRadius: 4,
                  bgcolor: alpha(theme.palette.success.main, 0.08),
                  border: '1px solid',
                  borderColor: alpha(theme.palette.success.main, 0.1),
                }}
              >
                <WifiRoundedIcon fontSize="small" sx={{ color: theme.palette.success.main }} />
                <Typography variant="body2" sx={{ fontWeight: 700, color: theme.palette.success.dark }}>
                  192.168.1.40
                </Typography>
              </Box>

              <Tooltip title="Global Search">
                <IconButton sx={{ bgcolor: 'rgba(0,0,0,0.03)' }}>
                  <SearchRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              <Tooltip title="Notifications">
                <IconButton sx={{ bgcolor: 'rgba(0,0,0,0.03)' }}>
                  <Badge color="error" variant="dot" overlap="circular">
                    <NotificationsRoundedIcon fontSize="small" />
                  </Badge>
                </IconButton>
              </Tooltip>
              
              <Divider orientation="vertical" flexItem sx={{ height: 24, alignSelf: 'center', mx: 0.5 }} />
              
              <Box 
                sx={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: '50%', 
                  bgcolor: alpha(theme.palette.primary.main, 0.15),
                  color: 'primary.main',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                  border: '2px solid transparent',
                  transition: 'all 0.2s',
                  '&:hover': {
                    borderColor: 'primary.main',
                    transform: 'scale(1.05)'
                  }
                }}
              >
                AD
              </Box>
            </Box>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flex: 1,
            p: { xs: 2, md: 4 },
            pb: { xs: 10, md: 4 },
            minWidth: 0,
            maxWidth: '1600px',
            mx: 'auto',
            width: '100%',
          }}
        >
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </Box>

        {/* Mobile Bottom Navigation */}
        <Paper
          elevation={0}
          sx={{
            position: 'fixed',
            display: { xs: 'block', md: 'none' },
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1000,
            borderTop: '1px solid',
            borderColor: 'divider',
            bgcolor: alpha(theme.palette.background.paper, 0.8),
            backdropFilter: 'blur(12px)',
          }}
        >
          <BottomNavigation
            showLabels
            value={navItems.find((n) => isActivePath(location.pathname, n.to))?.key || 'dashboard'}
            onChange={(_, key) => {
              const item = navItems.find((n) => n.key === key)
              if (item) navigate(item.to)
            }}
            sx={{ height: 72 }}
          >
            {navItems.map((n) => (
              <BottomNavigationAction 
                key={n.key} 
                value={n.key} 
                label={n.label} 
                icon={n.icon}
                sx={{
                  '&.Mui-selected': {
                    color: 'primary.main',
                    '& .MuiBottomNavigationAction-label': { fontWeight: 700 }
                  }
                }}
              />
            ))}
          </BottomNavigation>
        </Paper>
      </Box>
    </Box>
  )
}

