import { useState, useMemo } from 'react';
import {
  Box, Typography, TextField, InputAdornment, Chip, Card, CardMedia,
  CardContent, Switch, Tooltip, CircularProgress, Avatar, Stack,
  IconButton, FormControl, Select, MenuItem, InputLabel, Skeleton,
} from '@mui/material';
import {
  Search as SearchIcon,
  Edit as EditIcon,
  MenuBook as MenuBookIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { itemsApi } from '../../api/items.js';
import { categoriesApi } from '../../api/categories.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import ItemsPage from './ItemsPage.jsx';

const rs = (cents) =>
  `₹${(cents / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

function VegDot({ isVeg }) {
  return (
    <Box
      sx={{
        width: 18, height: 18, borderRadius: '3px', flexShrink: 0,
        border: `2px solid ${isVeg ? '#16A34A' : '#EF4444'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: isVeg ? '#16A34A' : '#EF4444' }} />
    </Box>
  );
}

function ItemCard({ item }) {
  const qc = useQueryClient();

  const toggleMutation = useMutation({
    mutationFn: (val) => itemsApi.update(item.id, { isAvailable: val }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['unified-menu'] }),
  });

  return (
    <Card
      elevation={0}
      sx={{
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        overflow: 'hidden',
        transition: 'box-shadow 0.15s, transform 0.15s',
        opacity: item.isAvailable ? 1 : 0.6,
        '&:hover': { boxShadow: '0 4px 20px rgba(0,0,0,0.08)', transform: 'translateY(-2px)' },
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}
    >
      {/* Image */}
      <Box sx={{ position: 'relative', height: 140, bgcolor: '#F8FAFC', flexShrink: 0 }}>
        {item.imageUrl ? (
          <CardMedia
            component="img"
            image={item.imageUrl}
            alt={item.name}
            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MenuBookIcon sx={{ fontSize: 40, color: '#CBD5E1' }} />
          </Box>
        )}
        {item.isFeatured && (
          <Chip
            label="Featured"
            size="small"
            sx={{
              position: 'absolute', top: 8, left: 8,
              bgcolor: '#F59E0B', color: '#fff',
              fontSize: '0.6rem', fontWeight: 700, height: 18,
              '& .MuiChip-label': { px: '6px' },
            }}
          />
        )}
        {item.shortCode && (
          <Chip
            label={item.shortCode}
            size="small"
            sx={{
              position: 'absolute', top: 8, right: 8,
              bgcolor: 'rgba(15,23,42,0.7)', color: '#fff',
              fontSize: '0.6rem', fontWeight: 600, height: 18,
              fontFamily: 'monospace',
              '& .MuiChip-label': { px: '6px' },
            }}
          />
        )}
      </Box>

      {/* Content */}
      <CardContent sx={{ p: 1.5, pt: 1.25, flex: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
          <VegDot isVeg={item.isVeg} />
          <Typography
            variant="body2"
            sx={{ fontWeight: 700, lineHeight: 1.3, flex: 1, fontSize: '0.82rem' }}
            title={item.name}
          >
            {item.name}
          </Typography>
        </Box>

        {item.categoryName && (
          <Typography variant="caption" sx={{ color: '#64748B', fontSize: '0.7rem' }}>
            {item.categoryName}
          </Typography>
        )}

        <Typography variant="body2" sx={{ fontWeight: 800, color: '#16A34A', fontSize: '0.9rem', mt: 'auto', pt: 0.5 }}>
          {rs(item.priceCents)}
        </Typography>

        {/* Footer: availability + edit */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 0.5, pt: 0.75, borderTop: '1px solid #F1F5F9' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Switch
              size="small"
              checked={item.isAvailable}
              onChange={(e) => toggleMutation.mutate(e.target.checked)}
              disabled={toggleMutation.isPending}
              sx={{
                '& .MuiSwitch-thumb': { bgcolor: item.isAvailable ? '#16A34A' : '#94A3B8' },
                '& .MuiSwitch-track': { bgcolor: item.isAvailable ? '#BBF7D0' : '#E2E8F0' },
              }}
            />
            <Typography variant="caption" sx={{ fontSize: '0.68rem', color: item.isAvailable ? '#16A34A' : '#94A3B8', fontWeight: 600 }}>
              {toggleMutation.isPending ? '…' : item.isAvailable ? 'On' : 'Off'}
            </Typography>
          </Box>

          {item.preparationTime && (
            <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.68rem' }}>
              {item.preparationTime} min
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

function SkeletonCard() {
  return (
    <Card elevation={0} sx={{ border: '1px solid #E2E8F0', borderRadius: '12px', overflow: 'hidden' }}>
      <Skeleton variant="rectangular" height={140} />
      <CardContent sx={{ p: 1.5 }}>
        <Skeleton width="80%" height={16} sx={{ mb: 0.5 }} />
        <Skeleton width="50%" height={12} sx={{ mb: 1 }} />
        <Skeleton width="40%" height={18} />
      </CardContent>
    </Card>
  );
}

export default function UnifiedMenuPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [availFilter, setAvailFilter] = useState('all');

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  const { data: itemsData, isLoading } = useQuery({
    queryKey: ['unified-menu'],
    queryFn: () => itemsApi.list({ limit: 500 }),
    staleTime: 30_000,
  });

  const allItems = itemsData?.data || [];

  const filtered = useMemo(() => {
    let list = allItems;

    if (selectedCategory !== 'all') {
      list = list.filter((i) => i.categoryId === selectedCategory);
    }
    if (availFilter === 'available') {
      list = list.filter((i) => i.isAvailable);
    } else if (availFilter === 'unavailable') {
      list = list.filter((i) => !i.isAvailable);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          (i.shortCode && i.shortCode.toLowerCase().includes(q)) ||
          (i.categoryName && i.categoryName.toLowerCase().includes(q))
      );
    }
    return list;
  }, [allItems, selectedCategory, search, availFilter]);

  // Group by category for "All" tab display
  const grouped = useMemo(() => {
    if (selectedCategory !== 'all') return null;
    const map = new Map();
    for (const item of filtered) {
      const key = item.categoryId || '__none__';
      const label = item.categoryName || 'Uncategorised';
      if (!map.has(key)) map.set(key, { label, items: [] });
      map.get(key).items.push(item);
    }
    return [...map.values()];
  }, [filtered, selectedCategory]);

  const availableCount   = allItems.filter((i) => i.isAvailable).length;
  const unavailableCount = allItems.length - availableCount;

  return (
    <Box>
      <PageHeader
        title="Unified Master Menu"
        subtitle={`${allItems.length} items · ${availableCount} available · ${unavailableCount} off`}
      />

      {/* Stats row */}
      <Stack direction="row" spacing={1.5} sx={{ mb: 2.5, flexWrap: 'wrap' }}>
        <Chip
          icon={<CheckCircleIcon sx={{ fontSize: '14px !important' }} />}
          label={`${availableCount} Available`}
          sx={{ bgcolor: '#F0FDF4', color: '#16A34A', border: '1px solid #BBF7D0', fontWeight: 600 }}
        />
        <Chip
          icon={<CancelIcon sx={{ fontSize: '14px !important' }} />}
          label={`${unavailableCount} Unavailable`}
          sx={{ bgcolor: '#FEF2F2', color: '#EF4444', border: '1px solid #FECACA', fontWeight: 600 }}
        />
        <Chip
          label={`${categories.length} Categories`}
          sx={{ bgcolor: '#F8FAFC', color: '#64748B', border: '1px solid #E2E8F0', fontWeight: 600 }}
        />
      </Stack>

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          placeholder="Search by name, code or category…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              </InputAdornment>
            ),
          }}
          sx={{ width: 300 }}
        />

        <FormControl size="small" sx={{ width: 160 }}>
          <InputLabel>Availability</InputLabel>
          <Select
            value={availFilter}
            onChange={(e) => setAvailFilter(e.target.value)}
            label="Availability"
          >
            <MenuItem value="all">All Items</MenuItem>
            <MenuItem value="available">Available</MenuItem>
            <MenuItem value="unavailable">Unavailable</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Category tabs */}
      <Box
        sx={{
          display: 'flex', gap: 1, mb: 3, flexWrap: 'nowrap',
          overflowX: 'auto', pb: 0.5,
          '&::-webkit-scrollbar': { height: 4 },
          '&::-webkit-scrollbar-thumb': { bgcolor: '#E2E8F0', borderRadius: 2 },
        }}
      >
        {[{ id: 'all', name: 'All', count: allItems.length }, ...categories.map((c) => ({
          id: c.id, name: c.name, count: allItems.filter((i) => i.categoryId === c.id).length,
        }))].map((cat) => (
          <Chip
            key={cat.id}
            label={`${cat.name} (${cat.count})`}
            onClick={() => setSelectedCategory(cat.id)}
            variant={selectedCategory === cat.id ? 'filled' : 'outlined'}
            sx={{
              flexShrink: 0,
              borderRadius: '8px',
              fontWeight: selectedCategory === cat.id ? 700 : 500,
              bgcolor: selectedCategory === cat.id ? '#16A34A' : 'transparent',
              color: selectedCategory === cat.id ? '#fff' : '#64748B',
              borderColor: selectedCategory === cat.id ? '#16A34A' : '#E2E8F0',
              '&:hover': {
                bgcolor: selectedCategory === cat.id ? '#15803D' : '#F8FAFC',
              },
            }}
          />
        ))}
      </Box>

      {/* Content */}
      {isLoading ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 2 }}>
          {Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)}
        </Box>
      ) : filtered.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <MenuBookIcon sx={{ fontSize: 56, color: '#CBD5E1', mb: 1.5 }} />
          <Typography color="text.secondary" fontWeight={500}>No items match your filters</Typography>
        </Box>
      ) : selectedCategory === 'all' && !search && availFilter === 'all' ? (
        /* Grouped by category */
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {grouped.map((group) => (
            <Box key={group.label}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem' }}>
                  {group.label}
                </Typography>
                <Chip
                  label={group.items.length}
                  size="small"
                  sx={{ height: 20, fontSize: '0.7rem', bgcolor: '#F1F5F9', color: '#64748B',
                    '& .MuiChip-label': { px: '6px' } }}
                />
                <Box sx={{ flex: 1, height: '1px', bgcolor: '#E2E8F0' }} />
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 2 }}>
                {group.items.map((item) => <ItemCard key={item.id} item={item} />)}
              </Box>
            </Box>
          ))}
        </Box>
      ) : (
        /* Flat grid (filtered or single category) */
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 2 }}>
          {filtered.map((item) => <ItemCard key={item.id} item={item} />)}
        </Box>
      )}
    </Box>
  );
}
