import { useState, useEffect } from 'react'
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

// Icons
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded'
import PointOfSaleRoundedIcon from '@mui/icons-material/PointOfSaleRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import KitchenRoundedIcon from '@mui/icons-material/KitchenRounded'
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded'
import RestaurantMenuRoundedIcon from '@mui/icons-material/RestaurantMenuRounded'
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'

import { ErrorBoundary } from './ErrorBoundary.jsx'

// ─── Color constants ──────────────────────────────────────────────────────────
const SB = '#0F172A'          // sidebar background — deep navy
const SB_LIGHT = '#1E293B'    // sidebar border / divider
const SB_TEXT = '#94A3B8'     // inactive nav text
const SB_MUTED = '#64748B'    // captions, secondary labels
const SB_ACTIVE_BG = 'rgba(99,102,241,0.12)'   // active nav item fill
const SB_ACTIVE_ICON = '#818CF8'               // active nav icon — indigo 400
const SB_HOVER_BG = 'rgba(255,255,255,0.05)'   // nav hover fill
const EMERALD = '#16A34A'     // logo box color

// ─── Nav items ────────────────────────────────────────────────────────────────
const navItems = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: <DashboardRoundedIcon fontSize="small" />,
    to: '/dashboard',
  },
  {
    key: 'pos',
    label: 'Point of Sale',
    icon: <PointOfSaleRoundedIcon fontSize="small" />,
    to: '/pos',
  },
  {
    key: 'bills',
    label: 'Bills & Payments',
    icon: <ReceiptLongRoundedIcon fontSize="small" />,
    to: '/bills',
  },
  {
    key: 'online',
    label: 'Kitchen Display',
    icon: <KitchenRoundedIcon fontSize="small" />,
    to: '/online-orders',
  },
  {
    key: 'reports',
    label: 'Reports',
    icon: <AssessmentRoundedIcon fontSize="small" />,
    to: '/reports',
  },
  {
    key: 'ops',
    label: 'Settings',
    icon: <TuneRoundedIcon fontSize="small" />,
    to: '/operations',
  },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────
function isActivePath(current, to) {
  return current === to || current.startsWith(to + '/')
}

function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

function formatDateTime(date) {
  const day = date.toLocaleDateString('en-GB', { weekday: 'short' })
  const d = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${day}, ${d} · ${time}`
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <Box
      component="aside"
      sx={{
        width: 240,
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        bgcolor: SB,
        borderRight: `1px solid ${SB_LIGHT}`,
        height: '100vh',
        flexShrink: 0,
        overflow: 'auto',
        // Custom scrollbar styled to match dark sidebar
        scrollbarWidth: 'thin',
        scrollbarColor: `${SB_LIGHT} transparent`,
        '&::-webkit-scrollbar': { width: '4px' },
        '&::-webkit-scrollbar-track': { background: 'transparent' },
        '&::-webkit-scrollbar-thumb': {
          backgroundColor: SB_LIGHT,
          borderRadius: '10px',
        },
      }}
    >
      {/* ── Logo area ── */}
      <Box sx={{ px: 2.5, py: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: '10px',
            bgcolor: EMERALD,
            display: 'grid',
            placeItems: 'center',
            color: '#fff',
            flexShrink: 0,
          }}
        >
          <RestaurantMenuRoundedIcon sx={{ fontSize: 20 }} />
        </Box>
        <Box>
          <Typography
            sx={{
              fontWeight: 800,
              fontSize: 15,
              color: '#fff',
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}
          >
            Le Frais
          </Typography>
          <Typography
            sx={{
              color: SB_MUTED,
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: '0.1em',
              lineHeight: 1,
              mt: 0.25,
            }}
          >
            FRONTOFFICE
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ borderColor: SB_LIGHT, mx: 2 }} />

      {/* ── Navigation ── */}
      <List
        sx={{
          flex: 1,
          px: 1.5,
          py: 1.5,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.5,
        }}
      >
        {navItems.map((item) => {
          const active = isActivePath(location.pathname, item.to)
          return (
            <ListItemButton
              key={item.key}
              onClick={() => navigate(item.to)}
              sx={{
                borderRadius: '8px',
                mx: 1,
                mb: 0.5,
                px: 1.5,
                py: 1.1,
                color: active ? '#fff' : SB_TEXT,
                bgcolor: active ? SB_ACTIVE_BG : 'transparent',
                borderLeft: active ? `3px solid #6366f1` : '3px solid transparent',
                transition: 'all 0.18s ease',
                '& .MuiListItemIcon-root': {
                  minWidth: 34,
                  color: active ? SB_ACTIVE_ICON : SB_MUTED,
                  transition: 'color 0.18s ease',
                },
                '&:hover': {
                  bgcolor: active ? SB_ACTIVE_BG : SB_HOVER_BG,
                  color: '#fff',
                  '& .MuiListItemIcon-root': { color: active ? SB_ACTIVE_ICON : '#94A3B8' },
                },
              }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{
                  fontWeight: 600,
                  fontSize: 14,
                  color: 'inherit',
                }}
              />
            </ListItemButton>
          )
        })}
      </List>

      <Divider sx={{ borderColor: SB_LIGHT, mx: 2 }} />

      {/* ── User section ── */}
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        {/* Avatar */}
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: '50%',
            bgcolor: 'rgba(99,102,241,0.2)',
            color: '#818CF8',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 800,
            fontSize: 12,
            flexShrink: 0,
            fontFamily: '"Outfit", "Inter", sans-serif',
          }}
        >
          AD
        </Box>

        {/* Name / role */}
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: 13,
              color: '#fff',
              lineHeight: 1.2,
            }}
            noWrap
          >
            Le Frais Admin
          </Typography>
          <Typography
            sx={{ color: SB_MUTED, fontSize: 11, fontWeight: 500, lineHeight: 1.2 }}
            noWrap
          >
            Manager
          </Typography>
        </Box>

        {/* Logout */}
        <Tooltip title="Sign out" placement="right">
          <IconButton
            size="small"
            sx={{
              color: SB_MUTED,
              flexShrink: 0,
              '&:hover': { color: '#fff', bgcolor: SB_HOVER_BG },
            }}
          >
            <LogoutRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  )
}

// ─── Topbar ───────────────────────────────────────────────────────────────────
function Topbar() {
  const theme = useTheme()
  const now = useNow(60_000)

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar sx={{ gap: 1.5, px: { xs: 2, md: 3 }, minHeight: { xs: 56, md: 60 } }}>
        {/* Mobile brand text */}
        <Typography
          variant="h6"
          sx={{
            fontWeight: 900,
            letterSpacing: '-0.04em',
            background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            display: { xs: 'block', md: 'none' },
          }}
        >
          Le Frais
        </Typography>

        <Box sx={{ flex: 1 }} />

        {/* Right-side cluster */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {/* Date + time chip */}
          <Box
            sx={{
              display: { xs: 'none', sm: 'flex' },
              alignItems: 'center',
              gap: 0.75,
              px: 1.5,
              py: 0.75,
              borderRadius: '8px',
              bgcolor: 'rgba(0,0,0,0.04)',
              border: '1px solid rgba(0,0,0,0.06)',
            }}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 600, color: 'text.secondary', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}
            >
              {formatDateTime(now)}
            </Typography>
          </Box>

          {/* Notifications */}
          <Tooltip title="Notifications">
            <IconButton
              size="small"
              sx={{
                bgcolor: 'rgba(0,0,0,0.03)',
                border: '1px solid rgba(0,0,0,0.06)',
                borderRadius: '8px',
                width: 36,
                height: 36,
                '&:hover': { bgcolor: 'rgba(0,0,0,0.07)' },
              }}
            >
              <Badge color="error" variant="dot" overlap="circular">
                <NotificationsRoundedIcon sx={{ fontSize: 18 }} />
              </Badge>
            </IconButton>
          </Tooltip>

          <Divider
            orientation="vertical"
            flexItem
            sx={{ height: 22, alignSelf: 'center', borderColor: 'rgba(0,0,0,0.08)' }}
          />

          {/* User avatar */}
          <Tooltip title="Le Frais Admin">
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                bgcolor: alpha(theme.palette.primary.main, 0.10),
                color: 'primary.main',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 12,
                cursor: 'pointer',
                border: `1px solid ${alpha(theme.palette.primary.main, 0.18)}`,
                fontFamily: '"Outfit", "Inter", sans-serif',
                transition: 'all 0.18s',
                '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.18) },
              }}
            >
              AD
            </Box>
          </Tooltip>
        </Box>
      </Toolbar>
    </AppBar>
  )
}

// ─── Mobile bottom nav ────────────────────────────────────────────────────────
function MobileBottomNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const theme = useTheme()

  const activeKey = navItems.find((n) => isActivePath(location.pathname, n.to))?.key || 'dashboard'

  return (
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
        bgcolor: alpha(theme.palette.background.paper, 0.92),
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      <BottomNavigation
        showLabels
        value={activeKey}
        onChange={(_, key) => {
          const item = navItems.find((n) => n.key === key)
          if (item) navigate(item.to)
        }}
        sx={{
          height: 'calc(64px + env(safe-area-inset-bottom))',
          pb: 'env(safe-area-inset-bottom)',
          '& .MuiBottomNavigationAction-root.Mui-selected': { color: '#6366f1' },
          '& .MuiBottomNavigationAction-label.Mui-selected': { fontWeight: 700 },
        }}
      >
        {navItems.map((n) => (
          <BottomNavigationAction
            key={n.key}
            value={n.key}
            label={n.label}
            icon={
              <Box sx={{ '& svg': { fontSize: '18px !important' } }}>
                {n.icon}
              </Box>
            }
            sx={{
              minWidth: 0,
              px: 0.25,
              '& .MuiBottomNavigationAction-label': {
                fontSize: 9,
                fontWeight: 600,
                mt: 0.25,
                whiteSpace: 'nowrap',
              },
            }}
          />
        ))}
      </BottomNavigation>
    </Paper>
  )
}

// ─── AppShell root ────────────────────────────────────────────────────────────
export function AppShell() {
  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}>
      <Sidebar />

      {/* Main content column */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          overflow: 'hidden',
          minWidth: 0,
        }}
      >
        <Topbar />

        <Box
          component="main"
          sx={{
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
            bgcolor: 'background.default',
            p: { xs: 2, md: 3 },
            pb: { xs: 'calc(96px + env(safe-area-inset-bottom))', md: 3 },
          }}
        >
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </Box>
      </Box>

      <MobileBottomNav />
    </Box>
  )
}
