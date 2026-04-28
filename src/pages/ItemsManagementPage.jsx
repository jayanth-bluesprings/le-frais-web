import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
  useTheme,
  alpha,
  Avatar,
  Tab,
  Tabs,
  InputAdornment,
} from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded'
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord'
import { useMemo, useState } from 'react'
import { usePosStore } from '../state/posStore.js'

function ItemEditorDialog({ open, onClose, initial, categories, onSave }) {
  const theme = useTheme()
  const [draft, setDraft] = useState(() => initial || {})

  const canSave = (draft.name || '').trim().length > 0

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="sm" 
      fullWidth
      PaperProps={{
        sx: { borderRadius: 4, backgroundImage: 'none' }
      }}
    >
      <DialogTitle sx={{ p: 3, pb: 0, fontWeight: 900, fontSize: 24 }}>
        {draft.id ? 'Refine Item Details' : 'Create New Menu Item'}
      </DialogTitle>
      <DialogContent sx={{ p: 3 }}>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <TextField
            autoFocus
            label="What's the dish called?"
            placeholder="e.g. Signature Truffle Pasta"
            value={draft.name || ''}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            fullWidth
            InputProps={{ sx: { borderRadius: 3 } }}
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Standard Price"
              placeholder="0.00"
              value={draft.price ?? ''}
              onChange={(e) => setDraft((d) => ({ ...d, price: e.target.value }))}
              fullWidth
              inputMode="decimal"
              InputProps={{ 
                startAdornment: <Typography sx={{ mr: 1, fontWeight: 900 }}>₹</Typography>,
                sx: { borderRadius: 3 } 
              }}
            />
            <Select
              value={draft.categoryId || 'cat_all'}
              onChange={(e) => setDraft((d) => ({ ...d, categoryId: e.target.value }))}
              fullWidth
              sx={{ borderRadius: 3 }}
            >
              {categories.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </Select>
          </Stack>
          <TextField
            label="Visual URL (High Resolution)"
            placeholder="https://images.unsplash.com/..."
            value={draft.imageUrl || ''}
            onChange={(e) => setDraft((d) => ({ ...d, imageUrl: e.target.value }))}
            fullWidth
            InputProps={{ sx: { borderRadius: 3 } }}
          />
          
          <Box sx={{ p: 2, borderRadius: 3, bgcolor: alpha(theme.palette.primary.main, 0.05), border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}` }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.1em', mb: 1, display: 'block' }}>
              item preferences
            </Typography>
            <Stack direction="row" spacing={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={Boolean(draft.isVeg)}
                    onChange={(e) => setDraft((d) => ({ ...d, isVeg: e.target.checked }))}
                  />
                }
                label={<Typography sx={{ fontWeight: 700 }}>Vegetarian Only</Typography>}
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={draft.isActive ?? true}
                    onChange={(e) => setDraft((d) => ({ ...d, isActive: e.target.checked }))}
                  />
                }
                label={<Typography sx={{ fontWeight: 700 }}>Currently Active</Typography>}
              />
            </Stack>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 1 }}>
        <Button onClick={onClose} sx={{ fontWeight: 800, textTransform: 'none' }}>Discard</Button>
        <Button
          variant="contained"
          disabled={!canSave}
          onClick={() => onSave({ ...draft, price: Number(draft.price || 0) })}
          sx={{ borderRadius: 3, fontWeight: 800, px: 4, textTransform: 'none' }}
        >
          {draft.id ? 'Apply Changes' : 'Add to Menu'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export function ItemsManagementPage() {
  const theme = useTheme()
  const categories = usePosStore((s) => s.categories)
  const items = usePosStore((s) => s.items)
  const toggleItemActive = usePosStore((s) => s.actions.toggleItemActive)
  const upsertItem = usePosStore((s) => s.actions.upsertItem)

  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [editor, setEditor] = useState({ open: false, item: null })

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => (a.sort || 0) - (b.sort || 0)),
    [categories],
  )

  const visibleItems = useMemo(() => {
    const query = q.trim().toLowerCase()
    return items
      .filter((i) => (filter === 'all' ? true : i.categoryId === filter))
      .filter((i) => (!query ? true : i.name.toLowerCase().includes(query)))
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  }, [items, filter, q])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {/* Page Header */}
      <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>Menu Catalog</Typography>
          <Typography variant="body2" color="text.secondary">Manage your dishes, prices, and availability.</Typography>
        </Box>
        <Button
          variant="contained"
          size="large"
          startIcon={<AddRoundedIcon />}
          onClick={() => setEditor({ open: true, item: null })}
          sx={{ borderRadius: 3, fontWeight: 800, px: 3 }}
        >
          New Item
        </Button>
      </Box>

      {/* Primary Filtering & Search */}
      <Card sx={{ border: 'none', boxShadow: theme.shadows[1], borderRadius: 4 }}>
        <Box sx={{ p: 1, px: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Tabs 
            value={filter} 
            onChange={(e, v) => setFilter(v)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ flex: 1, minHeight: 48 }}
          >
            <Tab label="All Dishes" value="all" sx={{ fontWeight: 800, textTransform: 'none', minHeight: 48 }} />
            {sortedCategories
              .filter((c) => c.id !== 'cat_all')
              .map((c) => (
                <Tab key={c.id} label={c.name} value={c.id} sx={{ fontWeight: 800, textTransform: 'none', minHeight: 48 }} />
              ))}
          </Tabs>
          <TextField
            size="small"
            placeholder="Quick search..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            sx={{ width: 300 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              sx: { borderRadius: 3, bgcolor: alpha(theme.palette.background.default, 0.5) }
            }}
          />
        </Box>
      </Card>

      <Grid container spacing={3}>
        {visibleItems.map((i) => {
          const category = categories.find(c => c.id === i.categoryId)
          return (
            <Grid key={i.id} size={{ xs: 12, sm: 6, lg: 4, xl: 3 }}>
              <Card 
                sx={{ 
                  height: 340,
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: 4, 
                  overflow: 'hidden', 
                  transition: 'all 0.2s',
                  border: '1px solid',
                  borderColor: 'divider',
                  '&:hover': {
                    borderColor: 'primary.main',
                    boxShadow: theme.shadows[4],
                    transform: 'translateY(-4px)'
                  }
                }}
              >
                <Box
                  sx={{
                    height: 160,
                    bgcolor: 'action.hover',
                    backgroundImage: i.imageUrl ? `url(${i.imageUrl})` : 'none',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    position: 'relative'
                  }}
                >
                  <Box 
                    sx={{ 
                      position: 'absolute', 
                      top: 12, 
                      right: 12,
                      display: 'flex',
                      gap: 1
                    }}
                  >
                    <Chip 
                      label={i.isVeg ? 'VEG' : 'NON-VEG'} 
                      size="small" 
                      sx={{ 
                        bgcolor: 'background.paper', 
                        fontWeight: 900, 
                        fontSize: 9, 
                        height: 20,
                        color: i.isVeg ? 'success.main' : 'error.main',
                        border: '1px solid',
                        borderColor: i.isVeg ? alpha(theme.palette.success.main, 0.4) : alpha(theme.palette.error.main, 0.4)
                      }} 
                    />
                  </Box>
                </Box>
                <CardContent sx={{ p: 2.5, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 900, fontSize: 18, height: 28, overflow: 'hidden' }} noWrap title={i.name}>
                        {i.name}
                      </Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase' }}>
                        {category?.name || 'Uncategorized'}
                      </Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 900, fontSize: 20, color: 'primary.main', whiteSpace: 'nowrap' }}>
                      ₹{Number(i.price).toFixed(0)}
                    </Typography>
                  </Box>

                  <Divider sx={{ mt: 'auto', mb: 2, borderStyle: 'dashed' }} />

                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <FiberManualRecordIcon sx={{ fontSize: 10, color: i.isActive ? 'success.main' : 'text.disabled' }} />
                      <Typography variant="caption" sx={{ fontWeight: 800, color: i.isActive ? 'text.primary' : 'text.disabled' }}>
                        {i.isActive ? 'AVAILABLE' : 'HIDDEN'}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1}>
                      <IconButton
                        size="small"
                        onClick={() => setEditor({ open: true, item: i })}
                        sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05), border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.1) }}
                      >
                        <EditRoundedIcon fontSize="small" />
                      </IconButton>
                      <Switch
                        size="small"
                        checked={Boolean(i.isActive)}
                        onChange={() => toggleItemActive(i.id)}
                      />
                    </Stack>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )
        })}
        {visibleItems.length === 0 && (
          <Grid size={12}>
            <Box sx={{ py: 15, textAlign: 'center', opacity: 0.5 }}>
              <Avatar sx={{ width: 80, height: 80, mx: 'auto', mb: 2, bgcolor: 'divider' }}>
                <SearchRoundedIcon sx={{ fontSize: 32, color: 'text.secondary' }} />
              </Avatar>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>No Dishes Found</Typography>
              <Typography variant="body2">Try different filters or add a new recipe.</Typography>
            </Box>
          </Grid>
        )}
      </Grid>

      <ItemEditorDialog
        open={editor.open}
        onClose={() => setEditor({ open: false, item: null })}
        initial={editor.item || {}}
        categories={sortedCategories}
        onSave={(draft) => {
          upsertItem(draft)
          setEditor({ open: false, item: null })
        }}
      />
    </Box>
  )
}

