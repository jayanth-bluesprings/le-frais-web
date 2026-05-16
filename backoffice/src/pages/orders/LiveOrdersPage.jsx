import { useState } from 'react';
import {
  Box, Typography, Chip, Card, CardContent, IconButton,
  Button, Tooltip, Badge, Divider, Stack, CircularProgress,
  Menu, MenuItem as MuiMenuItem,
} from '@mui/material';
import {
  AccessTime as ClockIcon,
  TableRestaurant as TableIcon,
  DeliveryDining as DeliveryIcon,
  ShoppingBag as PickupIcon,
  Receipt as BillIcon,
  Refresh as RefreshIcon,
  MoreVert as MoreIcon,
  CancelOutlined as CancelIcon,
  ArrowForward as NextIcon,
  Circle as DotIcon,
  FiberManualRecord as LiveDotIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../../api/orders.js';
import PageHeader from '../../components/ui/PageHeader.jsx';

// ── Constants ────────────────────────────────────────────────────────────────

const LIVE_STATUSES = ['PLACED', 'ACCEPTED', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'];

const COLUMNS = [
  {
    key: 'PLACED',
    label: 'New Orders',
    statuses: ['PLACED'],
    color: '#F59E0B',
    bg: '#FFFBEB',
    border: '#FDE68A',
    nextStatus: 'ACCEPTED',
    nextLabel: 'Accept',
  },
  {
    key: 'CONFIRMED',
    label: 'Confirmed',
    statuses: ['ACCEPTED', 'CONFIRMED'],
    color: '#0EA5E9',
    bg: '#F0F9FF',
    border: '#BAE6FD',
    nextStatus: 'PREPARING',
    nextLabel: 'Start Preparing',
  },
  {
    key: 'PREPARING',
    label: 'Preparing',
    statuses: ['PREPARING'],
    color: '#8B5CF6',
    bg: '#F5F3FF',
    border: '#DDD6FE',
    nextStatus: 'READY',
    nextLabel: 'Mark Ready',
  },
  {
    key: 'READY',
    label: 'Ready',
    statuses: ['READY'],
    color: '#16A34A',
    bg: '#F0FDF4',
    border: '#BBF7D0',
    nextStatus: null, // dynamic — depends on order type
    nextLabel: null,
  },
  {
    key: 'OUT_FOR_DELIVERY',
    label: 'Out for Delivery',
    statuses: ['OUT_FOR_DELIVERY'],
    color: '#EF4444',
    bg: '#FEF2F2',
    border: '#FECACA',
    nextStatus: 'DELIVERED',
    nextLabel: 'Mark Delivered',
  },
];

const ORDER_TYPE_META = {
  'Dine In':    { icon: <TableIcon sx={{ fontSize: 14 }} />,    color: '#0EA5E9', bg: '#EFF6FF' },
  'Delivery':   { icon: <DeliveryIcon sx={{ fontSize: 14 }} />, color: '#8B5CF6', bg: '#F5F3FF' },
  'Pickup':     { icon: <PickupIcon sx={{ fontSize: 14 }} />,   color: '#F59E0B', bg: '#FFFBEB' },
  'Quick Bill': { icon: <BillIcon sx={{ fontSize: 14 }} />,     color: '#64748B', bg: '#F8FAFC' },
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function elapsed(isoDate) {
  const diff = Math.floor((Date.now() - new Date(isoDate)) / 1000);
  if (diff < 60)  return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

function shortId(order = {}) {
  if (order.orderNumber) return `#${order.orderNumber}`;
  return `#${(order.id || '').slice(0, 6).toUpperCase()}`;
}

function rs(amount) {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

// ── Order Card ───────────────────────────────────────────────────────────────

function OrderCard({ order, colColor, nextStatus, nextLabel }) {
  const qc = useQueryClient();
  const [menuAnchor, setMenuAnchor] = useState(null);

  const typeMeta = ORDER_TYPE_META[order.orderType] || ORDER_TYPE_META['Quick Bill'];

  // For READY orders, decide next status based on order type
  const resolvedNext   = nextStatus || (order.orderType === 'Delivery' ? 'OUT_FOR_DELIVERY' : 'COMPLETED');
  const resolvedLabel  = nextLabel  || (order.orderType === 'Delivery' ? 'Out for Delivery'  : 'Complete');

  const advanceMutation = useMutation({
    mutationFn: () => ordersApi.updateStatus(order.id, resolvedNext),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['live-orders'] }),
  });

  const cancelMutation = useMutation({
    mutationFn: () => ordersApi.cancel(order.id, 'Cancelled by admin'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['live-orders'] }),
  });

  const totalRs = order.total > 0
    ? rs(order.total)
    : order.items?.reduce((s, i) => s + i.price * i.quantity, 0)
        ? `₹${order.items.reduce((s, i) => s + i.price * i.quantity, 0).toLocaleString('en-IN')}`
        : null;

  return (
    <Card
      elevation={0}
      sx={{
        border: `1px solid #E2E8F0`,
        borderLeft: `4px solid ${colColor}`,
        borderRadius: '10px',
        mb: 1.5,
        transition: 'box-shadow 0.15s',
        '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.08)' },
      }}
    >
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        {/* Row 1: ID + type + time + menu */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 800, fontFamily: 'monospace', letterSpacing: '0.05em' }}>
            {shortId(order)}
          </Typography>
          <Chip
            icon={typeMeta.icon}
            label={order.orderType}
            size="small"
            sx={{
              height: 18, fontSize: '0.65rem', fontWeight: 600,
              bgcolor: typeMeta.bg, color: typeMeta.color,
              border: `1px solid ${typeMeta.color}22`,
              '& .MuiChip-label': { pl: 0.25, pr: '6px' },
              '& .MuiChip-icon': { ml: '4px', mr: 0 },
            }}
          />
          <Box sx={{ flex: 1 }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25, color: '#94A3B8' }}>
            <ClockIcon sx={{ fontSize: 11 }} />
            <Typography variant="caption" sx={{ fontSize: '0.68rem' }}>{elapsed(order.createdAt)}</Typography>
          </Box>
          <IconButton size="small" sx={{ p: 0.25 }} onClick={(e) => setMenuAnchor(e.currentTarget)}>
            <MoreIcon sx={{ fontSize: 16, color: '#94A3B8' }} />
          </IconButton>
        </Box>

        {/* Row 2: Customer + table */}
        {(order.customerName || order.tableNumber) && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
            {order.tableNumber && (
              <Chip
                label={`Table ${order.tableNumber}`}
                size="small"
                sx={{ height: 16, fontSize: '0.62rem', bgcolor: '#F1F5F9', color: '#475569',
                  '& .MuiChip-label': { px: '6px' } }}
              />
            )}
            {order.customerName && (
              <Typography variant="caption" sx={{ color: '#64748B', fontSize: '0.72rem' }}>
                {order.customerName}
              </Typography>
            )}
          </Box>
        )}

        {/* Row 3: Items */}
        <Box sx={{ mb: 1 }}>
          {(order.items || []).slice(0, 3).map((item, i) => (
            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.25 }}>
              <DotIcon sx={{ fontSize: 5, color: '#CBD5E1', flexShrink: 0 }} />
              <Typography variant="caption" sx={{ fontSize: '0.72rem', color: '#374151' }} noWrap>
                {item.quantity}× {item.name}
              </Typography>
            </Box>
          ))}
          {(order.items || []).length > 3 && (
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.68rem', pl: 1.25 }}>
              +{order.items.length - 3} more item{order.items.length - 3 > 1 ? 's' : ''}
            </Typography>
          )}
        </Box>

        {/* Row 4: Total + action */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pt: 0.75, borderTop: '1px solid #F1F5F9' }}>
          {totalRs ? (
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#16A34A', fontSize: '0.82rem' }}>
              {totalRs}
            </Typography>
          ) : <Box />}

          <Button
            size="small"
            variant="contained"
            endIcon={advanceMutation.isPending ? <CircularProgress size={12} color="inherit" /> : <NextIcon sx={{ fontSize: 13 }} />}
            disabled={advanceMutation.isPending || cancelMutation.isPending}
            onClick={() => advanceMutation.mutate()}
            sx={{
              height: 26, fontSize: '0.68rem', fontWeight: 700, borderRadius: '6px',
              bgcolor: colColor, '&:hover': { bgcolor: colColor, filter: 'brightness(0.9)' },
              boxShadow: 'none', textTransform: 'none', px: 1.25,
            }}
          >
            {resolvedLabel}
          </Button>
        </Box>
      </CardContent>

      {/* Overflow menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        PaperProps={{ elevation: 3, sx: { borderRadius: '8px', minWidth: 150 } }}
      >
        <MuiMenuItem
          onClick={() => { cancelMutation.mutate(); setMenuAnchor(null); }}
          sx={{ fontSize: '0.82rem', color: '#EF4444', gap: 1 }}
        >
          <CancelIcon sx={{ fontSize: 16 }} />
          Cancel Order
        </MuiMenuItem>
      </Menu>
    </Card>
  );
}

// ── Column ───────────────────────────────────────────────────────────────────

function Column({ col, orders }) {
  return (
    <Box
      sx={{
        width: 260,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        bgcolor: col.bg,
        border: `1px solid ${col.border}`,
        borderRadius: '12px',
        overflow: 'hidden',
      }}
    >
      {/* Column header */}
      <Box sx={{ px: 1.75, py: 1.25, borderBottom: `1px solid ${col.border}`, display: 'flex', alignItems: 'center', gap: 1 }}>
        <DotIcon sx={{ fontSize: 10, color: col.color }} />
        <Typography variant="body2" sx={{ fontWeight: 700, color: col.color, flex: 1, fontSize: '0.82rem' }}>
          {col.label}
        </Typography>
        <Chip
          label={orders.length}
          size="small"
          sx={{
            height: 18, minWidth: 22, fontWeight: 700, fontSize: '0.68rem',
            bgcolor: col.color, color: '#fff',
            '& .MuiChip-label': { px: '6px' },
          }}
        />
      </Box>

      {/* Cards */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 1.25, maxHeight: 'calc(100vh - 220px)',
        '&::-webkit-scrollbar': { width: 3 },
        '&::-webkit-scrollbar-thumb': { bgcolor: col.border, borderRadius: 2 },
      }}>
        {orders.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.75rem' }}>
              No orders
            </Typography>
          </Box>
        ) : (
          orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              colColor={col.color}
              nextStatus={col.nextStatus}
              nextLabel={col.nextLabel}
            />
          ))
        )}
      </Box>
    </Box>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function LiveOrdersPage() {
  const qc = useQueryClient();
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['live-orders'],
    queryFn: async () => {
      const res = await ordersApi.list({ limit: 200 });
      setLastRefresh(new Date());
      return res.data || [];
    },
    refetchInterval: 15_000,
    staleTime: 10_000,
  });

  const allOrders = data || [];
  const liveOrders = allOrders.filter((o) => LIVE_STATUSES.includes(o.status));
  const liveCount  = liveOrders.length;

  const byColumn = COLUMNS.map((col) => ({
    ...col,
    orders: liveOrders.filter((o) => col.statuses.includes(o.status))
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
  }));

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <PageHeader
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <span>Live Order Tracking</span>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <LiveDotIcon sx={{ fontSize: 10, color: '#16A34A',
                animation: 'pulse 1.5s ease-in-out infinite',
                '@keyframes pulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.3 } },
              }} />
              <Typography variant="caption" sx={{ color: '#16A34A', fontWeight: 700, fontSize: '0.72rem' }}>
                LIVE
              </Typography>
            </Box>
          </Box>
        }
        subtitle={`${liveCount} active order${liveCount !== 1 ? 's' : ''} · refreshes every 15s`}
        action={
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.7rem' }}>
              Updated {elapsed(lastRefresh)}
            </Typography>
            <Tooltip title="Refresh now">
              <IconButton
                size="small"
                onClick={() => qc.invalidateQueries({ queryKey: ['live-orders'] })}
                sx={{ bgcolor: '#F1F5F9', '&:hover': { bgcolor: '#E2E8F0' } }}
              >
                <RefreshIcon sx={{ fontSize: 16, animation: isFetching ? 'spin 0.8s linear infinite' : 'none',
                  '@keyframes spin': { '0%': { transform: 'rotate(0deg)' }, '100%': { transform: 'rotate(360deg)' } } }} />
              </IconButton>
            </Tooltip>
          </Stack>
        }
      />

      {/* Summary chips */}
      <Stack direction="row" spacing={1} sx={{ mb: 2.5, flexWrap: 'wrap' }}>
        {COLUMNS.map((col) => {
          const count = liveOrders.filter((o) => col.statuses.includes(o.status)).length;
          return (
            <Chip
              key={col.key}
              label={`${col.label}: ${count}`}
              size="small"
              sx={{
                bgcolor: col.bg, color: col.color,
                border: `1px solid ${col.border}`,
                fontWeight: 600, fontSize: '0.72rem',
              }}
            />
          );
        })}
      </Stack>

      {/* Board */}
      {isLoading ? (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <CircularProgress size={40} />
        </Box>
      ) : (
        <Box
          sx={{
            display: 'flex', gap: 1.5, overflowX: 'auto', pb: 2, flex: 1,
            '&::-webkit-scrollbar': { height: 6 },
            '&::-webkit-scrollbar-thumb': { bgcolor: '#E2E8F0', borderRadius: 3 },
          }}
        >
          {byColumn.map((col) => (
            <Column key={col.key} col={col} orders={col.orders} />
          ))}
        </Box>
      )}
    </Box>
  );
}
