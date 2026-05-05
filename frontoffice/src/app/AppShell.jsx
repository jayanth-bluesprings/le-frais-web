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
import KitchenRoundedIcon from '@mui/icons-material/KitchenRounded'
import { ErrorBoundary } from './ErrorBoundary.jsx'

const navItems = [
  { key: 'dashboard', label: 'Dashboard', icon: <HomeRoundedIcon fontSize="small" />, to: '/dashboard' },
  { key: 'pos', label: 'POS', icon: <RestaurantMenuRoundedIcon fontSize="small" />, to: '/pos' },
  { key: 'bills', label: 'Bills', icon: <ReceiptLongRoundedIcon fontSize="small" />, to: '/bills' },
  { key: 'online', label: 'Kitchen', icon: <KitchenRoundedIcon fontSize="small" />, to: '/online-orders' },
  { key: 'reports', label: 'Reports', icon: <AssessmentRoundedIcon fontSize="small" />, to: '/reports' },
  { key: 'ops', label: 'Operations', icon: <SettingsRoundedIcon fontSize="small" />, to: '/operations' },
]

function isActivePath(current, to) {
  return current === to || current.startsWith(to + '/')
}

export function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const theme = useTheme()

  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}>
      {/* Desktop Sidebar — 220px with icon + label */}
      <Box
        component="aside"
        sx={{
          width: 220,
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          borderRight: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          height: '100vh',
          overflow: 'auto',
          flexShrink: 0,
        }}
      >
        {/* Brand */}
        <Box sx={{ px: 2.5, py: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 2.5,
              bgcolor: 'primary.main',
              display: 'grid',
              placeItems: 'center',
              boxShadow: `0 6px 14px -4px ${alpha(theme.palette.primary.main, 0.45)}`,
              color: '#fff',
              flexShrink: 0,
            }}
          >
            <RestaurantMenuRoundedIcon sx={{ fontSize: 20 }} />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 900, fontSize: 15, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              PulsePOS
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: 10, lineHeight: 1 }}>
              Restaurant OS
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ mx: 2, borderStyle: 'dashed' }} />

        {/* Navigation */}
        <List sx={{ flex: 1, px: 1.5, py: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {navItems.map((item) => {
            const selected = isActivePath(location.pathname, item.to)
            return (
              <ListItemButton
                key={item.key}
                selected={selected}
                onClick={() => navigate(item.to)}
                sx={{
                  borderRadius: 2.5,
                  px: 1.5,
                  py: 1.1,
                  transition: 'all 0.2s ease',
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    boxShadow: `0 4px 12px -2px ${alpha(theme.palette.primary.main, 0.35)}`,
                    '& .MuiListItemIcon-root': { color: 'inherit' },
                    '&:hover': { bgcolor: 'primary.dark' },
                  },
                  '&:hover:not(.Mui-selected)': {
                    bgcolor: alpha(theme.palette.primary.main, 0.06),
                    '& .MuiListItemIcon-root': { color: 'primary.main' },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 34, color: 'text.secondary', transition: 'color 0.2s' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontWeight: 700, fontSize: 14 }}
                />
              </ListItemButton>
            )
          })}
        </List>

        <Divider sx={{ mx: 2, borderStyle: 'dashed' }} />

        {/* User profile bottom */}
        <Box sx={{ px: 2, py: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: 'primary.main',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 800,
              fontSize: 12,
              flexShrink: 0,
            }}
          >
            AD
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 13, lineHeight: 1.2 }}>Admin</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: 10 }} noWrap>
              ayan.b@bluesprings.ai
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Main Content Column */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', minWidth: 0 }}>
        <AppBar position="sticky" elevation={0}>
          <Toolbar sx={{ gap: 2, px: { xs: 2, md: 3 } }}>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 900,
                letterSpacing: '-0.04em',
                background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                display: { xs: 'block', md: 'none' },
              }}
            >
              PulsePOS
            </Typography>

            <Box sx={{ flex: 1 }} />

            <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  px: 1.5,
                  py: 0.75,
                  borderRadius: 3,
                  bgcolor: alpha(theme.palette.success.main, 0.08),
                  border: '1px solid',
                  borderColor: alpha(theme.palette.success.main, 0.15),
                }}
              >
                <WifiRoundedIcon sx={{ fontSize: 14, color: 'success.main' }} />
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'success.dark' }}>
                  192.168.1.40
                </Typography>
              </Box>

              <Tooltip title="Notifications">
                <IconButton size="small" sx={{ bgcolor: 'rgba(0,0,0,0.03)' }}>
                  <Badge color="error" variant="dot" overlap="circular">
                    <NotificationsRoundedIcon fontSize="small" />
                  </Badge>
                </IconButton>
              </Tooltip>

              <Divider orientation="vertical" flexItem sx={{ height: 22, alignSelf: 'center' }} />

              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  bgcolor: alpha(theme.palette.primary.main, 0.12),
                  color: 'primary.main',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.2) },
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
            minHeight: 0,
            overflow: 'auto',
            p: { xs: 2, md: 3 },
            pb: { xs: 10, md: 3 },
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
            bgcolor: alpha(theme.palette.background.paper, 0.9),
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
            sx={{ height: 68 }}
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
                    '& .MuiBottomNavigationAction-label': { fontWeight: 700 },
                  },
                  minWidth: 0,
                }}
              />
            ))}
          </BottomNavigation>
        </Paper>
      </Box>
    </Box>
  )
}
