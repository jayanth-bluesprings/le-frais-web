import { useState } from 'react';
import {
  Box, List, ListItemButton, ListItemIcon, ListItemText,
  Collapse, Typography, Divider, Avatar, Tooltip, Chip,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  TrackChanges as TrackChangesIcon,
  PointOfSale as PointOfSaleIcon,
  Restaurant as RestaurantIcon,
  Storefront as StorefrontIcon,
  Layers as LayersIcon,
  Tune as TuneIcon,
  FormatListBulleted as FormatListBulletedIcon,
  StickyNote2 as StickyNote2Icon,
  Category as CategoryIcon,
  LocalDining as LocalDiningIcon,
  CloudUpload as CloudUploadIcon,
  ShoppingCart as ShoppingCartIcon,
  TwoWheeler as TwoWheelerIcon,
  Assessment as AssessmentIcon,
  Hub as HubIcon,
  PeopleAlt as PeopleAltIcon,
  WhatsApp as WhatsAppIcon,
  Inventory as InventoryIcon,
  Extension as ExtensionIcon,
  GetApp as GetAppIcon,
  History as HistoryIcon,
  Settings as SettingsIcon,
  MenuBook as MenuBookIcon,
  Group as GroupIcon,
  LocalOffer as LocalOfferIcon,
  Star as StarIcon,
  ManageAccounts as ManageAccountsIcon,
  ExpandLess, ExpandMore,
  Logout as LogoutIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';

const SB       = '#0F172A';
const SB_LIGHT = '#1E293B';
const ACCENT   = '#16A34A';
const ACCENT_BG = 'rgba(22,163,74,0.12)';
const TEXT_MUTED  = '#94A3B8';
const TEXT_ACTIVE = '#FFFFFF';

const sm = { fontSize: 'small' };

const NAV = [
  {
    label: 'Revenue Dashboard',
    icon: <DashboardIcon {...sm} />,
    path: '/dashboard',
    isNew: true,
  },
  {
    label: 'Live Order Tracking',
    icon: <TrackChangesIcon {...sm} />,
    path: '/orders/live',
  },
  {
    label: 'POS Configuration',
    icon: <PointOfSaleIcon {...sm} />,
    expand: true,
  },
  {
    label: 'Menu Management',
    icon: <RestaurantIcon {...sm} />,
    children: [
      { label: 'Outlet Menu',             icon: <StorefrontIcon {...sm} />,          path: '#' },
      { label: 'Unified Master Menu',      icon: <LayersIcon {...sm} />,              path: '/menu/unified' },
      { label: 'Option Group',             icon: <TuneIcon {...sm} />,               path: '#' },
      { label: 'Modifier Groups',          icon: <FormatListBulletedIcon {...sm} />,  path: '#' },
      { label: 'Item Notes',               icon: <StickyNote2Icon {...sm} />,         path: '#' },
      { label: 'Categories',              icon: <CategoryIcon {...sm} />,            path: '/menu/categories' },
      { label: 'Items',                   icon: <MenuBookIcon {...sm} />,            path: '/menu/items' },
      { label: 'Nutrition Configuration', icon: <LocalDiningIcon {...sm} />,         path: '#' },
      { label: 'Upload Menu In Bulk',     icon: <CloudUploadIcon {...sm} />,         path: '/menu/bulk-upload' },
    ],
  },
  {
    label: 'Online Order',
    icon: <ShoppingCartIcon {...sm} />,
    expand: true,
  },
  {
    label: 'Delivery Platforms',
    icon: <TwoWheelerIcon {...sm} />,
    path: '#',
  },
  {
    label: 'Reports',
    icon: <AssessmentIcon {...sm} />,
    expand: true,
  },
  {
    label: 'Centralized Ordering Hub',
    icon: <HubIcon {...sm} />,
    path: '#',
    isNew: true,
  },
  {
    label: 'CRM Hub',
    icon: <PeopleAltIcon {...sm} />,
    children: [
      { label: 'Customers',  icon: <GroupIcon {...sm} />,         path: '/customers' },
      { label: 'Discounts',  icon: <LocalOfferIcon {...sm} />,    path: '/discounts' },
      { label: 'Reviews',    icon: <StarIcon {...sm} />,          path: '/reviews' },
    ],
    isNew: true,
  },
  {
    label: 'WhatsApp Marketing',
    icon: <WhatsAppIcon {...sm} />,
    path: '#',
    isNew: true,
  },
  {
    label: 'Inventory Management',
    icon: <InventoryIcon {...sm} />,
    path: '#',
  },
  {
    label: 'Third Party Integrations',
    icon: <ExtensionIcon {...sm} />,
    path: '/integrations',
  },
  {
    label: 'Get TMBill Apps',
    icon: <GetAppIcon {...sm} />,
    path: '#',
    isNew: true,
  },
  {
    label: 'Logs',
    icon: <HistoryIcon {...sm} />,
    expand: true,
  },
  {
    label: 'Settings',
    icon: <SettingsIcon {...sm} />,
    children: [
      { label: 'Staff Management', icon: <ManageAccountsIcon {...sm} />, path: '/staff' },
      { label: 'Restaurant Config', icon: <TuneIcon {...sm} />,          path: '/settings' },
    ],
  },
];

function NewBadge() {
  return (
    <Chip
      label="New"
      size="small"
      sx={{
        height: 16,
        fontSize: '0.6rem',
        fontWeight: 700,
        bgcolor: ACCENT,
        color: '#fff',
        borderRadius: '4px',
        ml: 0.5,
        '& .MuiChip-label': { px: '5px' },
      }}
    />
  );
}

function NavItem({ item, depth = 0 }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const hasChildren = Boolean(item.children?.length);
  const showArrow   = hasChildren || Boolean(item.expand);

  const [open, setOpen] = useState(() =>
    hasChildren && item.children.some((c) => c.path && pathname.startsWith(c.path))
  );

  const isActive = item.path && item.path !== '#' && pathname === item.path;

  const handleClick = () => {
    if (showArrow) { setOpen((o) => !o); return; }
    if (!item.path || item.path === '#') return;
    navigate(item.path);
  };

  return (
    <>
      <ListItemButton
        onClick={handleClick}
        sx={{
          mx: 1,
          mb: 0.5,
          borderRadius: '8px',
          pl: depth === 0 ? 1.5 : 4,
          py: 0.85,
          color: isActive ? TEXT_ACTIVE : TEXT_MUTED,
          bgcolor: isActive ? ACCENT_BG : 'transparent',
          '&:hover': {
            bgcolor: isActive ? ACCENT_BG : 'rgba(255,255,255,0.05)',
            color: TEXT_ACTIVE,
          },
          transition: 'all 0.15s ease',
        }}
      >
        <ListItemIcon sx={{ minWidth: 32, color: isActive ? ACCENT : 'inherit' }}>
          {item.icon}
        </ListItemIcon>
        <ListItemText
          primary={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <span>{item.label}</span>
              {item.isNew && <NewBadge />}
            </Box>
          }
          primaryTypographyProps={{
            fontSize: depth === 0 ? '0.875rem' : '0.82rem',
            fontWeight: isActive ? 600 : 400,
            component: 'div',
          }}
        />
        {showArrow && (open ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />)}
      </ListItemButton>

      {hasChildren && (
        <Collapse in={open} timeout="auto" unmountOnExit>
          <List disablePadding>
            {item.children.map((child) => (
              <NavItem key={child.label} item={child} depth={depth + 1} />
            ))}
          </List>
        </Collapse>
      )}
    </>
  );
}

export default function Sidebar({ width }) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        width,
        flexShrink: 0,
        bgcolor: SB,
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        borderRight: `1px solid ${SB_LIGHT}`,
        userSelect: 'none',
      }}
    >
      {/* Logo */}
      <Box sx={{ px: 2.5, py: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 36, height: 36, borderRadius: '10px',
            bgcolor: ACCENT,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <MenuBookIcon sx={{ color: '#fff', fontSize: 20 }} />
        </Box>
        <Box>
          <Typography variant="body1" sx={{ color: '#fff', fontWeight: 700, lineHeight: 1.2 }}>
            Le Frais
          </Typography>
          <Typography variant="caption" sx={{ color: TEXT_MUTED, fontSize: '0.68rem', letterSpacing: '0.08em' }}>
            BACKOFFICE
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ borderColor: SB_LIGHT, mx: 2, mb: 1 }} />

      {/* Nav */}
      <Box sx={{ flex: 1, overflowY: 'auto', py: 1,
        '&::-webkit-scrollbar': { width: 4 },
        '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
        '&::-webkit-scrollbar-thumb': { bgcolor: SB_LIGHT, borderRadius: 2 },
      }}>
        <List disablePadding>
          {NAV.map((item) => (
            <NavItem key={item.label} item={item} />
          ))}
        </List>
      </Box>

      <Divider sx={{ borderColor: SB_LIGHT, mx: 2 }} />

      {/* User */}
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Avatar sx={{ width: 34, height: 34, bgcolor: ACCENT, fontSize: '0.85rem', fontWeight: 700, flexShrink: 0 }}>
          {user?.name?.[0]?.toUpperCase() || 'A'}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ color: TEXT_ACTIVE, fontWeight: 600, lineHeight: 1.2 }}>
            {user?.name || 'Admin'}
          </Typography>
          <Typography variant="caption" sx={{ color: TEXT_MUTED, fontSize: '0.72rem', textTransform: 'capitalize' }}>
            {user?.role || 'owner'}
          </Typography>
        </Box>
        <Tooltip title="Log out">
          <ListItemButton
            onClick={() => { logout(); navigate('/login'); }}
            sx={{
              p: 0.5, borderRadius: '6px', minWidth: 0, width: 28, height: 28,
              color: TEXT_MUTED,
              '&:hover': { bgcolor: 'rgba(255,255,255,0.08)', color: '#fff' },
            }}
          >
            <LogoutIcon sx={{ fontSize: 16 }} />
          </ListItemButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
