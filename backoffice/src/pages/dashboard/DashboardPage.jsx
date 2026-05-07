import { useState } from 'react';
import {
  Box, Card, CardContent, Typography, Grid, Skeleton,
  LinearProgress, Divider, Tab, Tabs, Chip, Alert,
} from '@mui/material';
import {
  AttachMoney as RevenueIcon,
  ShoppingCart as OrdersIcon,
  TrendingUp as TrendIcon,
  LocalOffer as DiscountIcon,
  Receipt as TaxIcon,
  AccessTime as TimeIcon,
  CheckCircle as FulfilledIcon,
  BarChart as BarIcon,
} from '@mui/icons-material';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, Cell, Legend,
} from 'recharts';
import { useQueries } from '@tanstack/react-query';
import { format, startOfDay, endOfDay } from 'date-fns';
import { analyticsApi } from '../../api/analytics.js';
import StatCard from '../../components/ui/StatCard.jsx';

// ── Helpers ──────────────────────────────────────────────────────────────────

const rs = (v) => `Rs ${Number(v ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const num = (n) => Number(n ?? 0);

const CHART_COLORS = ['#16A34A', '#0EA5E9', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

const MEAL_COLORS = {
  midnight:  '#6366F1',
  breakfast: '#F59E0B',
  lunch:     '#10B981',
  snacks:    '#F97316',
  dinner:    '#EF4444',
};

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionCard({ title, children, action }) {
  return (
    <Card sx={{ mb: 2.5 }}>
      <Box
        sx={{
          px: 2.5, py: 2,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          borderBottom: '1px solid', borderColor: 'divider',
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>
          {title}
        </Typography>
        {action}
      </Box>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        {children}
      </CardContent>
    </Card>
  );
}

function PaymentBar({ method, count, amountCents, percentage, color }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
        <Typography variant="body2" sx={{ fontWeight: 500, textTransform: 'capitalize' }}>
          {method.replace(/_/g, ' ')} ({count})
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {rs(amountCents / 100)} ({percentage}%)
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={percentage}
        sx={{
          height: 8, borderRadius: 4,
          bgcolor: '#E2E8F0',
          '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 4 },
        }}
      />
    </Box>
  );
}

function HourlyChart({ data, loading }) {
  if (loading) return <Skeleton variant="rectangular" height={220} sx={{ borderRadius: 2 }} />;
  const hasData = data?.some((d) => d.revenue > 0);
  if (!hasData) return (
    <Box sx={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Box sx={{ textAlign: 'center' }}>
        <BarIcon sx={{ fontSize: 48, color: '#CBD5E1', mb: 1 }} />
        <Typography color="text.secondary" variant="body2">No orders recorded today</Typography>
      </Box>
    </Box>
  );
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} barCategoryGap="35%">
        <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10, fill: '#94A3B8' }}
          tickLine={false}
          axisLine={false}
          interval={1}
        />
        <YAxis
          tickFormatter={(v) => `Rs ${Number(v).toFixed(0)}`}
          tick={{ fontSize: 10, fill: '#94A3B8' }}
          tickLine={false}
          axisLine={false}
          width={55}
        />
        <ReTooltip
          formatter={(v) => [rs(v), 'Revenue']}
          contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
          cursor={{ fill: '#F1F5F9' }}
        />
        <Bar dataKey="revenue" radius={[4, 4, 0, 0]}>
          {data?.map((_, i) => (
            <Cell key={i} fill={i % 2 === 0 ? '#6366F1' : '#818CF8'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function MealTimeChart({ data, loading, totalRevenue }) {
  if (loading) return <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2 }} />;
  const hasData = data?.some((d) => d.revenue > 0);
  return (
    <Box>
      {data?.map((d) => (
        <Box key={d.period} sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
            <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.82rem' }}>
              {d.label}
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Typography variant="body2" color="text.secondary">{d.orders} orders</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 80, textAlign: 'right' }}>
                {rs(d.revenue)}
              </Typography>
            </Box>
          </Box>
          <LinearProgress
            variant="determinate"
            value={totalRevenue > 0 ? Math.min(100, d.revenue / totalRevenue * 100) : 0}
            sx={{
              height: 10, borderRadius: 5,
              bgcolor: '#F1F5F9',
              '& .MuiLinearProgress-bar': {
                bgcolor: d.color,
                borderRadius: 5,
              },
            }}
          />
        </Box>
      ))}
      {!hasData && (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
          No meal time data available
        </Typography>
      )}
    </Box>
  );
}

function TopItemsTable({ data, loading, type }) {
  const items = type === 'top' ? data?.topSelling : data?.lowSelling;
  if (loading) return <Skeleton variant="rectangular" height={180} sx={{ borderRadius: 2 }} />;
  if (!items?.length) return (
    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
      No order data available
    </Typography>
  );
  return (
    <Box>
      {items.slice(0, 8).map((item, i) => (
        <Box key={item.itemId || i} sx={{ display: 'flex', alignItems: 'center', py: 1.25, borderBottom: '1px solid #F1F5F9', '&:last-child': { borderBottom: 'none' } }}>
          <Box
            sx={{
              width: 24, height: 24, borderRadius: '6px',
              bgcolor: i < 3 ? '#FEF3C7' : '#F1F5F9',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              mr: 1.5, flexShrink: 0,
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 700, color: i < 3 ? '#B45309' : '#64748B', fontSize: '0.7rem' }}>
              {i + 1}
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }} noWrap>
            {item.name}
          </Typography>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>{item.quantity} sold</Typography>
            <Typography variant="caption" color="text.secondary">{rs(item.revenue)}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function CategoryTable({ data, loading }) {
  if (loading) return <Skeleton variant="rectangular" height={160} sx={{ borderRadius: 2 }} />;
  if (!data?.length) return (
    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
      No category data available
    </Typography>
  );
  return (
    <Box>
      {data.map((row, i) => (
        <Box key={i} sx={{ py: 1.5, borderBottom: '1px solid #F1F5F9', '&:last-child': { borderBottom: 'none' } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.category}</Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Typography variant="caption" color="text.secondary">{row.orders} orders</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{rs(row.revenue)}</Typography>
            </Box>
          </Box>
          <LinearProgress
            variant="determinate"
            value={row.percentage}
            sx={{
              height: 6, borderRadius: 3,
              bgcolor: '#F1F5F9',
              '& .MuiLinearProgress-bar': { bgcolor: CHART_COLORS[i % CHART_COLORS.length], borderRadius: 3 },
            }}
          />
          <Typography variant="caption" color="text.secondary">{row.percentage}% of sales</Typography>
        </Box>
      ))}
    </Box>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [itemTab, setItemTab] = useState(0);

  const today = { start: startOfDay(new Date()), end: endOfDay(new Date()) };

  const queries = useQueries({
    queries: [
      { queryKey: ['revenue-summary', today], queryFn: () => analyticsApi.revenueSummary(today) },
      { queryKey: ['hourly', today],           queryFn: () => analyticsApi.hourly(today) },
      { queryKey: ['meal-time', today],        queryFn: () => analyticsApi.mealTime(today) },
      { queryKey: ['top-items', today],        queryFn: () => analyticsApi.topItems(today) },
      { queryKey: ['category-breakdown', today], queryFn: () => analyticsApi.categoryBreakdown(today) },
      { queryKey: ['order-lifecycle', today],  queryFn: () => analyticsApi.orderLifecycle(today) },
      { queryKey: ['discounts-tax', today],    queryFn: () => analyticsApi.discountsTax(today) },
    ],
  });

  const [summary, hourly, mealTime, topItems, categories, lifecycle, discountsTax] = queries;
  const isLoading = queries.some((q) => q.isLoading);
  const hasError  = queries.some((q) => q.isError);

  const s  = summary.data;
  const lc = lifecycle.data;
  const dt = discountsTax.data;
  const totalMealRevenue = mealTime.data?.reduce((acc, d) => acc + d.revenue, 0) || 0;

  const dateLabel = `${format(today.start, 'dd MMM yyyy')} — Todays Snapshot`;

  return (
    <Box>
      {/* Date banner */}
      <Box sx={{ mb: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
          📅 {dateLabel}
        </Typography>
        {s && (
          <Typography variant="caption" color="text.secondary">
            Last updated: {format(new Date(), 'hh:mm a')}
          </Typography>
        )}
      </Box>

      {hasError && (
        <Alert severity="warning" sx={{ mb: 2.5, borderRadius: '10px' }}>
          Some analytics sections could not be loaded. Check your backend connection.
        </Alert>
      )}

      {/* ── Row 1: Sales Statistics + Payment Statistics ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        {/* Sales Statistics */}
        <Grid item xs={12} md={7}>
          <Card sx={{ height: '100%' }}>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>
                Sales Statistics
              </Typography>
              {s && (
                <Typography variant="caption" color="text.secondary">
                  Total Sales: {rs(s.totalRevenue)} ({s.totalOrders} orders)
                </Typography>
              )}
            </Box>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Grid container spacing={1.5}>
                <Grid item xs={6}>
                  <StatCard
                    loading={summary.isLoading}
                    icon={<RevenueIcon sx={{ fontSize: 22 }} />}
                    label="Total Sales"
                    value={s ? rs(s.totalRevenue) : '—'}
                    sub={`${num(s?.totalOrders)} orders`}
                    color="#16A34A"
                  />
                </Grid>
                <Grid item xs={6}>
                  <StatCard
                    loading={summary.isLoading}
                    icon={<TrendIcon sx={{ fontSize: 22 }} />}
                    label="Net Sales"
                    value={s ? rs(s.netSales) : '—'}
                    sub={`${num(s?.totalOrders)} orders`}
                    color="#0EA5E9"
                  />
                </Grid>
                <Grid item xs={6}>
                  <StatCard
                    loading={summary.isLoading}
                    icon={<OrdersIcon sx={{ fontSize: 22 }} />}
                    label="Offline Sales"
                    value={s ? rs(s.offlineSales) : '—'}
                    sub={`${num(s?.totalOrders)} orders`}
                    color="#F59E0B"
                  />
                </Grid>
                <Grid item xs={6}>
                  <StatCard
                    loading={summary.isLoading}
                    icon={<TrendIcon sx={{ fontSize: 22 }} />}
                    label="Online Sales"
                    value={s ? rs(s.onlineSales) : '—'}
                    sub="0 orders"
                    color="#8B5CF6"
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Payment Statistics */}
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%' }}>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>
                Payment Statistics
                {s && (
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    ({rs(s.totalRevenue)})
                  </Typography>
                )}
              </Typography>
            </Box>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              {summary.isLoading ? (
                [1, 2].map((k) => <Skeleton key={k} height={40} sx={{ mb: 1 }} />)
              ) : s?.paymentMethods?.length ? (
                s.paymentMethods.map((pm, i) => (
                  <PaymentBar
                    key={pm.method}
                    method={pm.method}
                    count={pm.count}
                    amountCents={pm.amountCents}
                    percentage={pm.percentage}
                    color={CHART_COLORS[i % CHART_COLORS.length]}
                  />
                ))
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                  No payment records yet
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ── Row 2: Hourly Revenue Chart ── */}
      <SectionCard title="Hourly Revenue Analysis">
        <HourlyChart data={hourly.data} loading={hourly.isLoading} />
      </SectionCard>

      {/* ── Row 3: Meal Time Analysis ── */}
      <SectionCard
        title="Meal Time-Based Revenue Analysis"
        action={
          s && (
            <Chip
              label={`Total: ${rs(s.totalRevenue)}`}
              size="small"
              sx={{ bgcolor: '#F0FDF4', color: '#16A34A', fontWeight: 600, border: '1px solid #BBF7D0' }}
            />
          )
        }
      >
        <MealTimeChart
          data={mealTime.data}
          loading={mealTime.isLoading}
          totalRevenue={totalMealRevenue}
        />
      </SectionCard>

      {/* ── Row 4: Order Type + Order Lifecycle ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>Order Type Statistics</Typography>
            </Box>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              {summary.isLoading ? (
                <Skeleton height={60} />
              ) : s?.orderTypes?.length ? (
                s.orderTypes.map((ot, i) => {
                  const total = s.totalRevenue;
                  const pct = total > 0 ? Math.round(ot.revenue / total * 100) : 0;
                  return (
                    <Box key={ot.type} sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: i < s.orderTypes.length - 1 ? 2 : 0 }}>
                      <Box
                        sx={{
                          width: 42, height: 42, borderRadius: '10px',
                          bgcolor: `${CHART_COLORS[i]}18`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <OrdersIcon sx={{ color: CHART_COLORS[i], fontSize: 20 }} />
                      </Box>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, textTransform: 'capitalize' }}>
                          {ot.type.replace(/_/g, ' ')}
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                          {rs(ot.revenue)}{' '}
                          <Typography component="span" variant="caption" color="text.secondary">
                            ({ot.count} orders · {pct}%)
                          </Typography>
                        </Typography>
                      </Box>
                    </Box>
                  );
                })
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                  No order type data
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>Order Lifecycle</Typography>
            </Box>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 }, display: 'flex', gap: 2 }}>
              <Card variant="outlined" sx={{ flex: 1, p: 2, border: '1px solid #E2E8F0', boxShadow: 'none' }}>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <FulfilledIcon sx={{ color: '#16A34A', fontSize: 24 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">Fulfilled Orders</Typography>
                    {lifecycle.isLoading ? <Skeleton width={80} /> : (
                      <>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {rs(lc?.revenue ?? 0)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {lc?.fulfilledOrders ?? 0} orders
                        </Typography>
                      </>
                    )}
                  </Box>
                </Box>
              </Card>
              <Card variant="outlined" sx={{ flex: 1, p: 2, border: '1px solid #E2E8F0', boxShadow: 'none' }}>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <TimeIcon sx={{ color: '#F59E0B', fontSize: 24 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">Table Turn Around</Typography>
                    {lifecycle.isLoading ? <Skeleton width={60} /> : (
                      <>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {lc?.avgTableTurnover ?? 0}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">Minutes avg.</Typography>
                      </>
                    )}
                  </Box>
                </Box>
              </Card>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ── Row 5: Discounts + Tax ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>Discounts</Typography>
            </Box>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Grid container spacing={1.5}>
                {[
                  { label: 'Total Discounts', val: dt?.totalDiscount, color: '#EF4444' },
                  { label: 'Offline Discounts', val: dt?.offlineDiscount, color: '#F97316' },
                  { label: 'Online Discounts', val: dt?.onlineDiscount, color: '#8B5CF6' },
                ].map(({ label, val, color }) => (
                  <Grid item xs={4} key={label}>
                    <Box sx={{ textAlign: 'center', p: 1.5, bgcolor: '#F8FAFC', borderRadius: '10px' }}>
                      <DiscountIcon sx={{ color, fontSize: 22, mb: 0.5 }} />
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        {discountsTax.isLoading ? <Skeleton /> : rs(val ?? 0)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2, display: 'block' }}>
                        {label}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>Tax Summary</Typography>
            </Box>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Grid container spacing={1.5}>
                {[
                  { label: 'Total Tax (GST)', val: dt?.totalTax, color: '#0EA5E9' },
                  { label: 'Service Charge', val: dt?.serviceCharge, color: '#10B981' },
                ].map(({ label, val, color }) => (
                  <Grid item xs={6} key={label}>
                    <Box sx={{ textAlign: 'center', p: 1.5, bgcolor: '#F8FAFC', borderRadius: '10px' }}>
                      <TaxIcon sx={{ color, fontSize: 22, mb: 0.5 }} />
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        {discountsTax.isLoading ? <Skeleton /> : rs(val ?? 0)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2, display: 'block' }}>
                        {label}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ── Row 6: Top/Low Items + Category Breakdown ── */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={6}>
          <Card>
            <Box sx={{ px: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Tabs
                value={itemTab}
                onChange={(_, v) => setItemTab(v)}
                sx={{ minHeight: 44, '& .MuiTab-root': { minHeight: 44, fontWeight: 600, fontSize: '0.8rem' } }}
              >
                <Tab label="Top Selling" />
                <Tab label="Low Selling" />
              </Tabs>
            </Box>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <TopItemsTable
                data={topItems.data}
                loading={topItems.isLoading}
                type={itemTab === 0 ? 'top' : 'low'}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>
                Sales by Category
              </Typography>
            </Box>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <CategoryTable data={categories.data} loading={categories.isLoading} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
