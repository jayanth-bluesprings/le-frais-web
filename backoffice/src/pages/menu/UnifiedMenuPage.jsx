import { useState, useMemo, useRef } from 'react';
import {
  Box, Typography, TextField, InputAdornment, Chip, Card, CardMedia,
  CardContent, Switch, Tooltip, CircularProgress, Avatar, Stack,
  IconButton, FormControl, Select, MenuItem, InputLabel, Skeleton,
  Button, Alert,
} from '@mui/material';
import {
  Search as SearchIcon,
  Edit as EditIcon,
  MenuBook as MenuBookIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  DragIndicator as DragIndicatorIcon,
  SwapVert as SwapVertIcon,
  Save as SaveIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { itemsApi } from '../../api/items.js';
import { categoriesApi } from '../../api/categories.js';
import PageHeader from '../../components/ui/PageHeader.jsx';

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

  // ── Reorder mode ────────────────────────────────────────────────────────
  const [isReordering, setIsReordering] = useState(false);
  const [reorderList, setReorderList] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const dragSrc = useRef(null);
  const qc = useQueryClient();

  function enterReorder() {
    setSaveError('');
    setReorderList([...allItems]);
    setIsReordering(true);
  }

  function exitReorder() {
    setIsReordering(false);
    setReorderList([]);
    setSaveError('');
  }

  function onDragStart(e, idx) {
    dragSrc.current = idx;
    e.dataTransfer.effectAllowed = 'move';
  }

  function onDragOver(e, idx) {
    e.preventDefault();
    if (dragSrc.current === null || dragSrc.current === idx) return;
    const src = reorderList[dragSrc.current];
    const tgt = reorderList[idx];
    if (src.categoryId !== tgt.categoryId) return; // no cross-category moves
    const next = [...reorderList];
    next.splice(dragSrc.current, 1);
    next.splice(idx, 0, src);
    dragSrc.current = idx;
    setReorderList(next);
  }

  function onDragEnd() {
    dragSrc.current = null;
  }

  async function saveOrder() {
    setIsSaving(true);
    setSaveError('');
    try {
      // Assign 0-based displayOrder within each category
      const byCat = new Map();
      for (const item of reorderList) {
        const key = item.categoryId || '__none__';
        if (!byCat.has(key)) byCat.set(key, []);
        byCat.get(key).push(item);
      }
      const updates = [];
      for (const items of byCat.values()) {
        items.forEach((item, i) => updates.push({ id: item.id, displayOrder: i }));
      }
      await itemsApi.reorder(updates);
      await qc.invalidateQueries({ queryKey: ['unified-menu'] });
      setIsReordering(false);
      setReorderList([]);
    } catch {
      setSaveError('Failed to save order. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }
  // ────────────────────────────────────────────────────────────────────────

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

  // ── Reorder view ────────────────────────────────────────────────────────
  if (isReordering) {
    // Group reorderList by category (preserve category display_order via categories array)
    const catOrder = categories.map((c) => c.id);
    const grouped = new Map();
    for (const item of reorderList) {
      const key = item.categoryId || '__none__';
      if (!grouped.has(key)) grouped.set(key, { label: item.categoryName || 'Uncategorised', items: [] });
      grouped.get(key).items.push(item);
    }
    // Sort groups by category display order
    const sortedGroups = [...grouped.entries()].sort(([a], [b]) => {
      const ia = catOrder.indexOf(a);
      const ib = catOrder.indexOf(b);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });

    return (
      <Box>
        <PageHeader title="Reorder Menu Items" subtitle="Drag items within a category to set display order" />

        {/* Toolbar */}
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
          <Button
            variant="contained"
            startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
            onClick={saveOrder}
            disabled={isSaving}
            sx={{ bgcolor: '#16A34A', '&:hover': { bgcolor: '#15803D' }, textTransform: 'none', fontWeight: 700 }}
          >
            {isSaving ? 'Saving…' : 'Save Order'}
          </Button>
          <Button
            variant="outlined"
            startIcon={<CloseIcon />}
            onClick={exitReorder}
            disabled={isSaving}
            sx={{ textTransform: 'none', color: '#64748B', borderColor: '#E2E8F0' }}
          >
            Cancel
          </Button>
          <Typography variant="caption" sx={{ color: '#94A3B8', ml: 1 }}>
            Drag items within a category • Cross-category moves are not allowed here
          </Typography>
        </Stack>

        {saveError && <Alert severity="error" sx={{ mb: 2 }}>{saveError}</Alert>}

        {/* Draggable list grouped by category */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {sortedGroups.map(([catId, { label, items: catItems }]) => (
            <Box key={catId}>
              {/* Category header */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '0.95rem' }}>{label}</Typography>
                <Chip label={catItems.length} size="small"
                  sx={{ height: 20, fontSize: '0.7rem', bgcolor: '#F1F5F9', color: '#64748B', '& .MuiChip-label': { px: '6px' } }} />
                <Box sx={{ flex: 1, height: '1px', bgcolor: '#E2E8F0' }} />
              </Box>

              {/* Draggable rows */}
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                {catItems.map((item) => {
                  const globalIdx = reorderList.findIndex((i) => i.id === item.id);
                  const posInCat = catItems.findIndex((i) => i.id === item.id);
                  return (
                    <Box
                      key={item.id}
                      draggable
                      onDragStart={(e) => onDragStart(e, globalIdx)}
                      onDragOver={(e) => onDragOver(e, globalIdx)}
                      onDragEnd={onDragEnd}
                      sx={{
                        display: 'flex', alignItems: 'center', gap: 1.5,
                        p: '10px 14px',
                        border: '1px solid #E2E8F0',
                        borderRadius: '10px',
                        bgcolor: '#fff',
                        cursor: 'grab',
                        userSelect: 'none',
                        '&:hover': { bgcolor: '#F8FAFC', borderColor: '#CBD5E1' },
                        '&:active': { cursor: 'grabbing' },
                      }}
                    >
                      <DragIndicatorIcon sx={{ color: '#CBD5E1', fontSize: 20, flexShrink: 0 }} />

                      {/* Position badge */}
                      <Box sx={{
                        width: 24, height: 24, borderRadius: '6px',
                        bgcolor: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B' }}>
                          {posInCat + 1}
                        </Typography>
                      </Box>

                      {/* Veg dot */}
                      <Box sx={{
                        width: 14, height: 14, borderRadius: '3px', flexShrink: 0,
                        border: `2px solid ${item.isVeg ? '#16A34A' : '#EF4444'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: item.isVeg ? '#16A34A' : '#EF4444' }} />
                      </Box>

                      {/* Thumbnail */}
                      {item.imageUrl ? (
                        <Box component="img" src={item.imageUrl} alt={item.name}
                          sx={{ width: 36, height: 36, borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }} />
                      ) : (
                        <Box sx={{ width: 36, height: 36, borderRadius: '6px', bgcolor: '#F1F5F9',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <MenuBookIcon sx={{ fontSize: 16, color: '#CBD5E1' }} />
                        </Box>
                      )}

                      <Typography sx={{ flex: 1, fontWeight: 600, fontSize: '0.875rem' }}>{item.name}</Typography>

                      <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: '#16A34A', flexShrink: 0 }}>
                        ₹{(item.priceCents / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    );
  }
  // ────────────────────────────────────────────────────────────────────────

  return (
    <Box>
      <PageHeader
        title="Unified Master Menu"
        subtitle={`${allItems.length} items · ${availableCount} available · ${unavailableCount} off`}
      />

      {/* Stats row */}
      <Stack direction="row" spacing={1.5} sx={{ mb: 2.5, flexWrap: 'wrap', alignItems: 'center' }}>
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
        <Box sx={{ flex: 1 }} />
        <Button
          variant="outlined"
          startIcon={<SwapVertIcon />}
          onClick={enterReorder}
          disabled={allItems.length === 0}
          sx={{ textTransform: 'none', fontWeight: 600, borderColor: '#E2E8F0', color: '#475569',
            '&:hover': { borderColor: '#16A34A', color: '#16A34A', bgcolor: '#F0FDF4' } }}
        >
          Reorder Items
        </Button>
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
