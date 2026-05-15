import {
  Box,
  Chip,
  Grid,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  TextField,
  Typography,
  useTheme,
  alpha,
  Card,
  ButtonBase,
} from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded'
import LocalDiningRoundedIcon from '@mui/icons-material/LocalDiningRounded'
import { useMemo, useState } from 'react'
import { usePosStore } from '../state/posStore.js'

function itemImageFallback(item) {
  const bg = item.isVeg ? '#f0fdf4' : '#fff7ed'
  const accent = item.isVeg ? '#16a34a' : '#ea580c'
  const text = String(item.name || 'Menu Item')
  const safeText = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .slice(0, 36)

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${bg}"/>
          <stop offset="1" stop-color="#ffffff"/>
        </linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#bg)"/>
      <circle cx="400" cy="210" r="128" fill="#ffffff" stroke="${accent}" stroke-width="18"/>
      <circle cx="400" cy="210" r="76" fill="${accent}" opacity="0.14"/>
      <path d="M304 210c40 46 152 46 192 0" fill="none" stroke="${accent}" stroke-width="18" stroke-linecap="round"/>
      <path d="M336 164h128" fill="none" stroke="${accent}" stroke-width="18" stroke-linecap="round"/>
      <text x="400" y="410" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="38" font-weight="800" fill="#111827">${safeText}</text>
    </svg>
  `

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

function ItemCard({ item, activeOrder, setLineQty, onAdd }) {
  const theme = useTheme()
  const line = activeOrder?.lines?.find((l) => l.itemId === item.id)
  const qty = line ? line.qty : 0
  const [imageFailed, setImageFailed] = useState(false)
  const imageSrc = !imageFailed && item.imageUrl ? item.imageUrl : itemImageFallback(item)

  const handleDecrement = (e) => {
    e.stopPropagation()
    if (line && qty > 0) setLineQty(activeOrder?.id, line.id, qty - 1)
  }

  const handleIncrement = (e) => {
    e.stopPropagation()
    if (item.isActive) onAdd()
  }

  return (
    <Card
      elevation={0}
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderRadius: 3,
        border: '1.5px solid',
        borderColor: qty > 0 ? 'primary.main' : 'divider',
        transition: 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease',
        opacity: item.isActive ? 1 : 0.55,
        '&:hover': item.isActive ? {
          transform: 'translateY(-3px)',
          boxShadow: `0 10px 24px -4px ${alpha(theme.palette.primary.main, 0.2)}`,
          borderColor: 'primary.main',
          '& .card-img': { transform: 'scale(1.05)' },
        } : {},
      }}
    >
      {/* Image area — 58% aspect ratio via padding trick, always same height */}
      <Box sx={{ position: 'relative', paddingTop: '58%', flexShrink: 0, overflow: 'hidden' }}>
        <Box
          component="img"
          className="card-img"
          src={imageSrc}
          alt={item.name}
          onError={() => setImageFailed(true)}
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
            backgroundColor: alpha(theme.palette.primary.main, 0.07),
            transition: 'transform 0.35s ease',
          }}
        />

        {/* Subtle bottom gradient */}
        <Box sx={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          height: '40%',
          background: 'linear-gradient(to top, rgba(0,0,0,0.22), transparent)',
          pointerEvents: 'none',
        }} />

        {/* Indian veg/non-veg indicator (classic square dot) */}
        <Box sx={{
          position: 'absolute', top: 7, right: 7,
          width: 16, height: 16, borderRadius: '3px',
          border: '1.5px solid',
          borderColor: item.isVeg ? '#16a34a' : '#dc2626',
          bgcolor: 'rgba(255,255,255,0.92)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Box sx={{
            width: 8, height: 8, borderRadius: '2px',
            bgcolor: item.isVeg ? '#16a34a' : '#dc2626',
          }} />
        </Box>

        {/* Cart quantity bubble */}
        {qty > 0 && (
          <Box sx={{
            position: 'absolute', top: 7, left: 7,
            minWidth: 22, height: 22, borderRadius: '50%',
            bgcolor: 'primary.main', color: '#fff',
            fontWeight: 900, fontSize: 11,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 2px 6px ${alpha(theme.palette.primary.main, 0.45)}`,
            px: 0.5,
          }}>
            {qty}
          </Box>
        )}

        {/* Out of stock overlay — more prominent */}
        {!item.isActive && (
          <Box sx={{
            position: 'absolute', inset: 0,
            bgcolor: 'rgba(255,255,255,0.72)',
            backdropFilter: 'blur(3px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Typography sx={{
              fontWeight: 900,
              fontSize: 12,
              letterSpacing: '0.08em',
              color: '#fff',
              bgcolor: 'error.main',
              px: 1.75,
              py: 0.6,
              borderRadius: 2,
              boxShadow: `0 2px 8px ${alpha('#dc2626', 0.45)}`,
              textTransform: 'uppercase',
            }}>
              Out of Stock
            </Typography>
          </Box>
        )}
      </Box>

      {/* Content — fixed-structure, never changes size */}
      <Box sx={{
        px: 1.25, pt: 1, pb: 1.25,
        display: 'flex', flexDirection: 'column', gap: 0.75,
        flex: 1, bgcolor: 'background.paper',
      }}>
        {/* Name — always 2 lines reserved so all cards stay same height */}
        <Typography sx={{
          fontWeight: 700,
          fontSize: '0.78rem',
          lineHeight: 1.4,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          minHeight: '2.2rem',
          color: 'text.primary',
        }}>
          {item.name}
        </Typography>

        {/* Price + action row — height is ALWAYS 32px regardless of + or stepper */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 32 }}>
          <Typography sx={{ fontWeight: 900, fontSize: '0.88rem', color: 'text.primary', lineHeight: 1 }}>
            ₹{Number(item.price).toFixed(0)}
          </Typography>

          {qty === 0 ? (
            /* Simple + button */
            <ButtonBase
              onClick={handleIncrement}
              disabled={!item.isActive}
              sx={{
                width: 32, height: 32,
                borderRadius: 1.5,
                bgcolor: 'primary.main',
                color: '#fff',
                flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 3px 8px ${alpha(theme.palette.primary.main, 0.35)}`,
                transition: 'background-color 0.15s, transform 0.15s',
                '&:hover': { bgcolor: 'primary.dark', transform: 'scale(1.08)' },
                '&:disabled': { bgcolor: 'action.disabledBackground', color: 'action.disabled', boxShadow: 'none' },
              }}
            >
              <AddRoundedIcon sx={{ fontSize: 18 }} />
            </ButtonBase>
          ) : (
            /* Inline stepper — same 32px height, replaces the + button */
            <Box sx={{
              display: 'flex', alignItems: 'center',
              height: 32,
              bgcolor: 'primary.main',
              borderRadius: 1.5,
              overflow: 'hidden',
              flexShrink: 0,
            }}>
              <IconButton
                size="small"
                onClick={handleDecrement}
                sx={{
                  width: 28, height: 32, borderRadius: 0,
                  color: '#fff',
                  '&:hover': { bgcolor: alpha('#000', 0.15) },
                }}
              >
                <RemoveRoundedIcon sx={{ fontSize: 14 }} />
              </IconButton>
              <Typography sx={{
                fontWeight: 900, fontSize: 13,
                minWidth: 22, textAlign: 'center',
                color: '#fff', userSelect: 'none', lineHeight: 1,
              }}>
                {qty}
              </Typography>
              <IconButton
                size="small"
                onClick={handleIncrement}
                sx={{
                  width: 28, height: 32, borderRadius: 0,
                  color: '#fff',
                  '&:hover': { bgcolor: alpha('#000', 0.15) },
                }}
              >
                <AddRoundedIcon sx={{ fontSize: 14 }} />
              </IconButton>
            </Box>
          )}
        </Box>
      </Box>
    </Card>
  )
}

export function MenuBrowser() {
  const categories = usePosStore((s) => s.categories)
  const items = usePosStore((s) => s.items)
  const activeCategoryId = usePosStore((s) => s.ui.activeCategoryId)
  const search = usePosStore((s) => s.ui.search)
  const setActiveCategory = usePosStore((s) => s.actions.setActiveCategory)
  const setSearch = usePosStore((s) => s.actions.setSearch)
  const addItem = usePosStore((s) => s.actions.addItemToActiveOrder)
  const activeOrder = usePosStore((s) => {
    if (s.ui.orderMode === 'Dine-In') {
      const t = s.tables.find((t) => t.id === s.ui.activeTableId)
      if (!t || !t.activeOrderId) return null
      return s.orders.find((o) => o.id === t.activeOrderId) ?? null
    }
    const id = s.walkInOrders?.[s.ui.orderMode]
    if (!id) return null
    return s.orders.find((o) => o.id === id && o.status === 'running') ?? null
  })
  const setLineQty = usePosStore((s) => s.actions.setLineQty)

  const visibleItems = useMemo(() => {
    const q = (search || '').trim().toLowerCase()
    return items
      .filter((i) => (activeCategoryId === 'cat_all' ? true : i.categoryId === activeCategoryId))
      .filter((i) => (!q ? true : i.name.toLowerCase().includes(q)))
  }, [items, activeCategoryId, search])

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => (a.sort || 0) - (b.sort || 0)),
    [categories],
  )

  // Unfiltered item count per category (ignores search / active category)
  const itemCountByCategory = useMemo(() => {
    const map = {}
    for (const cat of categories) {
      map[cat.id] = items.filter((i) => i.categoryId === cat.id).length
    }
    return map
  }, [categories, items])

  return (
    <Box sx={{ display: 'flex', flex: 1, gap: 2, minHeight: 0 }}>

      {/* Category sidebar */}
      <Box sx={{
        width: 190,
        flexShrink: 0,
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        gap: 1.5,
        minHeight: 0,
      }}>
        <TextField
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search menu..."
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
            sx: { borderRadius: 3, bgcolor: 'background.default' },
          }}
        />

        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5 }}>
          <Typography variant="caption" sx={{
            fontWeight: 800, color: 'text.secondary',
            ml: 1, mb: 0.75, display: 'block',
            textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: 10,
          }}>
            Categories
          </Typography>
          <List sx={{ p: 0 }}>
            {sortedCategories.map((c) => {
              const count = itemCountByCategory[c.id] ?? 0
              const isSelected = c.id === activeCategoryId
              return (
                <ListItemButton
                  key={c.id}
                  selected={isSelected}
                  onClick={() => setActiveCategory(c.id)}
                  sx={{
                    borderRadius: 2, mb: 0.5, py: 0.75,
                    pr: 1,
                    transition: 'all 0.15s',
                    '&.Mui-selected': {
                      bgcolor: 'primary.main', color: 'primary.contrastText',
                      '&:hover': { bgcolor: 'primary.dark' },
                    },
                  }}
                >
                  <ListItemText
                    primary={c.name}
                    primaryTypographyProps={{ fontWeight: 700, fontSize: 13 }}
                    sx={{ mr: 0.5 }}
                  />
                  {/* Item count badge */}
                  <Box
                    component="span"
                    sx={{
                      minWidth: 20,
                      height: 20,
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      px: 0.75,
                      fontSize: 11,
                      fontWeight: 800,
                      flexShrink: 0,
                      bgcolor: isSelected
                        ? 'rgba(255,255,255,0.22)'
                        : 'action.selected',
                      color: isSelected ? 'inherit' : 'text.secondary',
                      lineHeight: 1,
                    }}
                  >
                    {count}
                  </Box>
                </ListItemButton>
              )
            })}
          </List>
        </Box>
      </Box>

      {/* Items grid */}
      <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {/* Mobile search */}
        <Box sx={{ display: { xs: 'flex', md: 'none' }, flexShrink: 0 }}>
          <TextField
            size="small" fullWidth
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu..."
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              sx: { borderRadius: 3, bgcolor: 'background.default' },
            }}
          />
        </Box>

        <Box
          sx={{
            display: { xs: 'flex', md: 'none' },
            gap: 1,
            overflowX: 'auto',
            pb: 0.5,
            flexShrink: 0,
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {sortedCategories.map((c) => {
            const count = itemCountByCategory[c.id] ?? 0
            const isSelected = c.id === activeCategoryId
            return (
              <Chip
                key={c.id}
                clickable
                color={isSelected ? 'primary' : 'default'}
                variant={isSelected ? 'filled' : 'outlined'}
                label={`${c.name} (${count})`}
                onClick={() => setActiveCategory(c.id)}
                sx={{ flexShrink: 0, fontWeight: 800 }}
              />
            )
          })}
        </Box>

        {/* Scrollable grid — ONLY this element scrolls */}
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5 }}>
          {/* MUI v9 Grid: use `size` prop, NOT xs/md/lg/xl item props */}
          <Grid container spacing={2}>
            {visibleItems.map((item) => (
              <Grid key={item.id} size={{ xs: 6, sm: 4, md: 4 }}>
                <ItemCard
                  item={item}
                  activeOrder={activeOrder}
                  setLineQty={setLineQty}
                  onAdd={() => addItem(item.id)}
                />
              </Grid>
            ))}

            {visibleItems.length === 0 && (
              <Grid size={12}>
                <Box sx={{
                  py: 8, textAlign: 'center',
                  bgcolor: 'background.default',
                  borderRadius: 4, border: '2px dashed', borderColor: 'divider',
                  color: 'text.secondary',
                  px: 4,
                }}>
                  <LocalDiningRoundedIcon sx={{ fontSize: 44, opacity: 0.18, mb: 1.5 }} />
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>No items found</Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    Try a different category or search term.
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: 'text.disabled', fontStyle: 'italic', display: 'block', maxWidth: 340, mx: 'auto' }}
                  >
                    Your menu will appear here once categories and items are configured in the backoffice.
                  </Typography>
                </Box>
              </Grid>
            )}
          </Grid>
        </Box>
      </Box>
    </Box>
  )
}
