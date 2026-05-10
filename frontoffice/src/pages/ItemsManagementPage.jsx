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
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
  useTheme,
  alpha,
  Avatar,
  Tab,
  Tabs,
  InputAdornment,
} from '@mui/material'
import AddRoundedIcon        from '@mui/icons-material/AddRounded'
import EditRoundedIcon        from '@mui/icons-material/EditRounded'
import SearchRoundedIcon      from '@mui/icons-material/SearchRounded'
import FiberManualRecordIcon  from '@mui/icons-material/FiberManualRecord'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import SyncRoundedIcon        from '@mui/icons-material/SyncRounded'
import { useMemo, useState } from 'react'
import { usePosStore } from '../state/posStore.js'
import { fetchPosMenu } from '../data/api.js'

// ── helpers ────────────────────────────────────────────────────────────────

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function effectiveSoldToday(item) {
  if (!item.soldTodayDate || item.soldTodayDate !== todayStr()) return 0
  return item.soldToday || 0
}

function isLimitReached(item) {
  return item.dailyLimit > 0 && effectiveSoldToday(item) >= item.dailyLimit
}

// ── ItemEditorDialog ───────────────────────────────────────────────────────

function ItemEditorDialog({ open, onClose, initial, categories, onSave }) {
  const theme = useTheme()
  // key prop on the outer Dialog forces remount when item changes,
  // so this useState always starts from the correct initial value.
  const [draft, setDraft] = useState(() => ({
    isActive: true,
    isVeg: false,
    dailyLimit: '',
    ...initial,
  }))

  const upd = (patch) => setDraft((d) => ({ ...d, ...patch }))
  const canSave = (draft.name || '').trim().length > 0

  const soldToday     = effectiveSoldToday(draft)
  const limitNum      = Number(draft.dailyLimit) || 0
  const limitProgress = limitNum > 0 ? Math.min((soldToday / limitNum) * 100, 100) : 0

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 4, backgroundImage: 'none' } }}
    >
      <DialogTitle sx={{ p: 3, pb: 0, fontWeight: 900, fontSize: 24 }}>
        {draft.id ? 'Edit Menu Item' : 'Create New Menu Item'}
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {/* Name */}
          <TextField
            autoFocus
            label="Dish Name"
            placeholder="e.g. Signature Truffle Pasta"
            value={draft.name || ''}
            onChange={(e) => upd({ name: e.target.value })}
            fullWidth
            InputProps={{ sx: { borderRadius: 3 } }}
          />

          {/* Price + Category */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Price"
              placeholder="0"
              value={draft.price ?? ''}
              onChange={(e) => upd({ price: e.target.value })}
              fullWidth
              inputMode="decimal"
              InputProps={{
                startAdornment: <Typography sx={{ mr: 1, fontWeight: 900 }}>₹</Typography>,
                sx: { borderRadius: 3 },
              }}
            />
            <Select
              value={draft.categoryId || categories[0]?.id || ''}
              onChange={(e) => upd({ categoryId: e.target.value })}
              fullWidth
              sx={{ borderRadius: 3 }}
            >
              {categories.map((c) => (
                <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
              ))}
            </Select>
          </Stack>

          {/* Image URL */}
          <TextField
            label="Image URL (High Resolution)"
            placeholder="https://images.unsplash.com/..."
            value={draft.imageUrl || ''}
            onChange={(e) => upd({ imageUrl: e.target.value })}
            fullWidth
            InputProps={{ sx: { borderRadius: 3 } }}
          />

          {/* Daily Limit */}
          <Box
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: alpha(theme.palette.warning.main, 0.05),
              border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`,
            }}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.1em', mb: 1.5, display: 'block' }}
            >
              Daily Quantity Limit
            </Typography>
            <Stack direction="row" spacing={2} alignItems="center">
              <TextField
                label="Max portions per day"
                placeholder="Unlimited"
                value={draft.dailyLimit ?? ''}
                onChange={(e) => {
                  const raw = e.target.value
                  upd({ dailyLimit: raw === '' ? '' : Math.max(0, parseInt(raw, 10) || 0) })
                }}
                type="number"
                inputProps={{ min: 0, step: 1 }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <LocalFireDepartmentIcon fontSize="small" color="warning" />
                    </InputAdornment>
                  ),
                  sx: { borderRadius: 3 },
                }}
                sx={{ flex: 1 }}
                helperText="Leave blank for unlimited. When reached, item auto-hides."
              />
              {limitNum > 0 && (
                <Box sx={{ minWidth: 120, textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                    TODAY
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1 }}>
                    {soldToday}
                    <Typography component="span" variant="caption" color="text.secondary">
                      /{limitNum}
                    </Typography>
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={limitProgress}
                    color={limitProgress >= 100 ? 'error' : limitProgress >= 75 ? 'warning' : 'success'}
                    sx={{ mt: 0.5, borderRadius: 2, height: 6 }}
                  />
                </Box>
              )}
            </Stack>
          </Box>

          {/* Toggles */}
          <Box
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: alpha(theme.palette.primary.main, 0.05),
              border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
            }}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.1em', mb: 1, display: 'block' }}
            >
              Item Preferences
            </Typography>
            <Stack direction="row" spacing={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={Boolean(draft.isVeg)}
                    onChange={(e) => upd({ isVeg: e.target.checked })}
                  />
                }
                label={<Typography sx={{ fontWeight: 700 }}>Vegetarian Only</Typography>}
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={Boolean(draft.isActive)}
                    onChange={(e) => upd({ isActive: e.target.checked })}
                    disabled={isLimitReached(draft)}
                  />
                }
                label={
                  <Typography sx={{ fontWeight: 700 }}>
                    {isLimitReached(draft) ? 'Limit Reached (auto-hidden)' : 'Currently Active'}
                  </Typography>
                }
              />
            </Stack>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 1 }}>
        <Button onClick={onClose} sx={{ fontWeight: 800, textTransform: 'none' }}>
          Discard
        </Button>
        <Button
          variant="contained"
          disabled={!canSave}
          onClick={() =>
            onSave({
              ...draft,
              price:      Number(draft.price || 0),
              dailyLimit: draft.dailyLimit === '' ? null : Number(draft.dailyLimit) || null,
            })
          }
          sx={{ borderRadius: 3, fontWeight: 800, px: 4, textTransform: 'none' }}
        >
          {draft.id ? 'Apply Changes' : 'Add to Menu'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// ── ItemsManagementPage ────────────────────────────────────────────────────

export function ItemsManagementPage() {
  const theme            = useTheme()
  const categories       = usePosStore((s) => s.categories)
  const items            = usePosStore((s) => s.items)
  const toggleItemActive   = usePosStore((s) => s.actions.toggleItemActive)
  const upsertItem         = usePosStore((s) => s.actions.upsertItem)
  const setMenuFromBackend = usePosStore((s) => s.actions.setMenuFromBackend)

  const [filter,   setFilter]   = useState('all')
  const [q,        setQ]        = useState('')
  const [editor,   setEditor]   = useState({ open: false, item: null })
  const [syncing,  setSyncing]  = useState(false)
  const [syncMsg,  setSyncMsg]  = useState(null) // { type: 'success'|'error', text }

  async function handleSyncFromBackoffice() {
    setSyncing(true)
    setSyncMsg(null)
    try {
      const { categories: cats, items: itms } = await fetchPosMenu()
      setMenuFromBackend(cats, itms)
      setSyncMsg({ type: 'success', text: `Menu synced — ${itms.length} items loaded` })
    } catch {
      setSyncMsg({ type: 'error', text: 'Failed to sync menu. Please try again.' })
    } finally {
      setSyncing(false)
      setTimeout(() => setSyncMsg(null), 4000)
    }
  }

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

  function openEditor(item) {
    setEditor({ open: true, item: item || null })
  }

  function closeEditor() {
    setEditor({ open: false, item: null })
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>
            Menu Catalog
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your dishes, prices, and availability.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center">
          {syncMsg && (
            <Typography
              variant="caption"
              sx={{
                color: syncMsg.type === 'success' ? '#16A34A' : '#DC2626',
                fontWeight: 600,
                fontSize: '0.78rem',
              }}
            >
              {syncMsg.text}
            </Typography>
          )}
          <Tooltip title="Pull latest menu from backoffice">
            <span>
              <Button
                variant="outlined"
                size="large"
                startIcon={
                  <SyncRoundedIcon
                    sx={{
                      animation: syncing ? 'spin 0.8s linear infinite' : 'none',
                      '@keyframes spin': { '0%': { transform: 'rotate(0deg)' }, '100%': { transform: 'rotate(360deg)' } },
                    }}
                  />
                }
                disabled={syncing}
                onClick={handleSyncFromBackoffice}
                sx={{ borderRadius: 3, fontWeight: 700, px: 2.5 }}
              >
                {syncing ? 'Syncing…' : 'Load from Backoffice'}
              </Button>
            </span>
          </Tooltip>
          <Button
            variant="contained"
            size="large"
            startIcon={<AddRoundedIcon />}
            onClick={() => openEditor(null)}
            sx={{ borderRadius: 3, fontWeight: 800, px: 3 }}
          >
            New Item
          </Button>
        </Stack>
      </Box>

      {/* Filter + Search bar */}
      <Card sx={{ border: 'none', boxShadow: theme.shadows[1], borderRadius: 4 }}>
        <Box sx={{ p: 1, px: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Tabs
            value={filter}
            onChange={(_, v) => setFilter(v)}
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
              sx: { borderRadius: 3, bgcolor: alpha(theme.palette.background.default, 0.5) },
            }}
          />
        </Box>
      </Card>

      {/* Item grid */}
      <Grid container spacing={3}>
        {visibleItems.map((item) => {
          const category    = categories.find((c) => c.id === item.categoryId)
          const sold        = effectiveSoldToday(item)
          const limitNum    = Number(item.dailyLimit) || 0
          const reached     = isLimitReached(item)
          const progress    = limitNum > 0 ? Math.min((sold / limitNum) * 100, 100) : 0
          const progressColor = progress >= 100 ? 'error' : progress >= 75 ? 'warning' : 'success'

          return (
            <Grid key={item.id} size={{ xs: 12, sm: 6, lg: 4, xl: 3 }}>
              <Card
                sx={{
                  height: 360,
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: 4,
                  overflow: 'hidden',
                  transition: 'all 0.2s',
                  border: '1px solid',
                  borderColor: reached ? 'error.light' : 'divider',
                  opacity: reached ? 0.8 : 1,
                  '&:hover': {
                    borderColor: reached ? 'error.main' : 'primary.main',
                    boxShadow: theme.shadows[4],
                    transform: 'translateY(-4px)',
                  },
                }}
              >
                {/* Image */}
                <Box
                  sx={{
                    height: 160,
                    bgcolor: 'action.hover',
                    backgroundImage: item.imageUrl ? `url(${item.imageUrl})` : 'none',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    position: 'relative',
                  }}
                >
                  <Box sx={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 1 }}>
                    <Chip
                      label={item.isVeg ? 'VEG' : 'NON-VEG'}
                      size="small"
                      sx={{
                        bgcolor: 'background.paper',
                        fontWeight: 900,
                        fontSize: 9,
                        height: 20,
                        color: item.isVeg ? 'success.main' : 'error.main',
                        border: '1px solid',
                        borderColor: item.isVeg
                          ? alpha(theme.palette.success.main, 0.4)
                          : alpha(theme.palette.error.main, 0.4),
                      }}
                    />
                  </Box>
                  {reached && (
                    <Box
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        bgcolor: alpha('#000', 0.45),
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Chip
                        label="SOLD OUT TODAY"
                        color="error"
                        sx={{ fontWeight: 900, fontSize: 11, letterSpacing: '0.05em' }}
                      />
                    </Box>
                  )}
                </Box>

                <CardContent sx={{ p: 2.5, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{ fontWeight: 900, fontSize: 17, overflow: 'hidden' }}
                        noWrap
                        title={item.name}
                      >
                        {item.name}
                      </Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase' }}>
                        {category?.name || 'Uncategorized'}
                      </Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 900, fontSize: 20, color: 'primary.main', whiteSpace: 'nowrap', ml: 1 }}>
                      ₹{Number(item.price).toFixed(0)}
                    </Typography>
                  </Box>

                  {/* Daily limit progress (shown only when limit is set) */}
                  {limitNum > 0 && (
                    <Box sx={{ mb: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <LocalFireDepartmentIcon sx={{ fontSize: 12 }} /> Daily limit
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 900, color: `${progressColor}.main` }}>
                          {sold} / {limitNum} sold
                        </Typography>
                      </Box>
                      <Tooltip title={`${sold} of ${limitNum} portions sold today`}>
                        <LinearProgress
                          variant="determinate"
                          value={progress}
                          color={progressColor}
                          sx={{ borderRadius: 2, height: 6 }}
                        />
                      </Tooltip>
                    </Box>
                  )}

                  <Divider sx={{ mt: 'auto', mb: 1.5, borderStyle: 'dashed' }} />

                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <FiberManualRecordIcon
                        sx={{
                          fontSize: 10,
                          color: reached ? 'error.main' : item.isActive ? 'success.main' : 'text.disabled',
                        }}
                      />
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 800,
                          color: reached ? 'error.main' : item.isActive ? 'text.primary' : 'text.disabled',
                        }}
                      >
                        {reached ? 'SOLD OUT' : item.isActive ? 'AVAILABLE' : 'HIDDEN'}
                      </Typography>
                    </Stack>

                    <Stack direction="row" spacing={1}>
                      <IconButton
                        size="small"
                        onClick={() => openEditor(item)}
                        sx={{
                          bgcolor: alpha(theme.palette.primary.main, 0.07),
                          border: '1px solid',
                          borderColor: alpha(theme.palette.primary.main, 0.15),
                        }}
                      >
                        <EditRoundedIcon fontSize="small" />
                      </IconButton>
                      <Tooltip title={reached ? 'Reset daily limit to re-enable' : ''}>
                        <span>
                          <Switch
                            size="small"
                            checked={Boolean(item.isActive) && !reached}
                            onChange={() => toggleItemActive(item.id)}
                            disabled={reached}
                          />
                        </span>
                      </Tooltip>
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

      {/*
        key={editor.item?.id || 'new'} forces the dialog to fully remount
        whenever a different item is selected, so useState initialises
        correctly every time (fixes the "empty fields on edit" bug).
      */}
      <ItemEditorDialog
        key={editor.item?.id || 'new'}
        open={editor.open}
        onClose={closeEditor}
        initial={editor.item || {}}
        categories={sortedCategories.filter((c) => c.id !== 'cat_all')}
        onSave={(draft) => {
          upsertItem(draft)
          closeEditor()
        }}
      />
    </Box>
  )
}
