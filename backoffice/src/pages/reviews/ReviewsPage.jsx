import { useState } from 'react';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Chip, Rating, IconButton,
  Tooltip, Pagination, LinearProgress, Grid,
} from '@mui/material';
import { Delete as DeleteIcon, Star as StarIcon } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewsApi } from '../../api/reviews.js';
import PageHeader from '../../components/ui/PageHeader.jsx';

const STAR_COLORS = ['', '#EF4444', '#F97316', '#F59E0B', '#22C55E', '#16A34A'];

export default function ReviewsPage() {
  const qc = useQueryClient();
  const [ratingFilter, setRatingFilter] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['reviews', ratingFilter, page],
    queryFn:  () => reviewsApi.list({ rating: ratingFilter || undefined, page, limit: 20 }),
    placeholderData: (prev) => prev,
  });

  const deleteMut = useMutation({
    mutationFn: reviewsApi.remove,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  });

  const reviews    = data?.data  || [];
  const stats      = data?.stats || {};
  const totalPages = data ? Math.ceil((data.total || 0) / 20) : 1;

  const starBars = [5, 4, 3, 2, 1].map((s) => ({
    star: s,
    count: stats[`${['', 'one', 'two', 'three', 'four', 'five'][s]}_star`] || 0,
    pct: stats.total ? ((stats[`${['', 'one', 'two', 'three', 'four', 'five'][s]}_star`] || 0) / stats.total) * 100 : 0,
  }));

  return (
    <Box>
      <PageHeader title="Reviews & Feedback" subtitle="Monitor customer satisfaction and feedback" />

      {/* Rating overview */}
      {!isLoading && stats.total > 0 && (
        <Card sx={{ mb: 3, p: 2.5 }}>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} sm={3} sx={{ textAlign: 'center' }}>
              <Typography variant="h2" fontWeight={800} color="primary.main">
                {stats.avg_rating?.toFixed(1) || '—'}
              </Typography>
              <Rating value={stats.avg_rating || 0} precision={0.1} readOnly size="small" />
              <Typography variant="caption" color="text.secondary">{stats.total} reviews</Typography>
            </Grid>
            <Grid item xs={12} sm={9}>
              {starBars.map(({ star, count, pct }) => (
                <Box key={star} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.75 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, width: 48 }}>
                    <StarIcon sx={{ fontSize: 14, color: STAR_COLORS[star] }} />
                    <Typography variant="caption" fontWeight={600}>{star}</Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={pct}
                    sx={{
                      flex: 1,
                      bgcolor: 'background.default',
                      '& .MuiLinearProgress-bar': { bgcolor: STAR_COLORS[star] },
                    }}
                  />
                  <Typography variant="caption" color="text.secondary" sx={{ width: 30, textAlign: 'right' }}>
                    {count}
                  </Typography>
                </Box>
              ))}
            </Grid>
          </Grid>
        </Card>
      )}

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 1, mb: 3, flexWrap: 'wrap' }}>
        {[{ label: 'All', value: '' }, { label: '5★', value: '5' }, { label: '4★', value: '4' }, { label: '3★', value: '3' }, { label: '2★', value: '2' }, { label: '1★', value: '1' }].map(({ label, value }) => (
          <Chip
            key={value}
            label={label}
            onClick={() => { setRatingFilter(value); setPage(1); }}
            color={ratingFilter === value ? 'primary' : 'default'}
            variant={ratingFilter === value ? 'filled' : 'outlined'}
            size="small"
          />
        ))}
      </Box>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Customer</TableCell>
                <TableCell>Rating</TableCell>
                <TableCell>Review</TableCell>
                <TableCell>Order</TableCell>
                <TableCell>Item</TableCell>
                <TableCell>Date</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>Loading…</TableCell></TableRow>
              ) : reviews.length === 0 ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>No reviews found</TableCell></TableRow>
              ) : reviews.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>{r.customer_name || 'Anonymous'}</Typography>
                    <Typography variant="caption" color="text.secondary">{r.customer_email || ''}</Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <StarIcon sx={{ fontSize: 14, color: STAR_COLORS[r.rating] }} />
                      <Typography variant="body2" fontWeight={700} sx={{ color: STAR_COLORS[r.rating] }}>
                        {r.rating}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ maxWidth: 280 }}>
                    {r.title && <Typography variant="body2" fontWeight={600} noWrap>{r.title}</Typography>}
                    {r.comment && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', whiteSpace: 'pre-wrap' }}>{r.comment}</Typography>}
                  </TableCell>
                  <TableCell>
                    {r.order_number
                      ? <Chip label={`#${r.order_number}`} size="small" variant="outlined" />
                      : <Typography variant="caption" color="text.secondary">—</Typography>}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{r.item_name || '—'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {new Date(r.created_at).toLocaleDateString('en-IN')}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Delete review">
                      <IconButton size="small" color="error" onClick={() => deleteMut.mutate(r.id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <Pagination count={totalPages} page={page} onChange={(_, v) => setPage(v)} color="primary" size="small" />
          </Box>
        )}
      </Card>
    </Box>
  );
}
