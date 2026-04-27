import {
  Box,
  Button,
  Chip,
  Divider,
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
  ButtonBase,
  Card,
  CardContent,
} from '@mui/material'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord'
import ShoppingCartRoundedIcon from '@mui/icons-material/ShoppingCartRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded'
import LocalDiningRoundedIcon from '@mui/icons-material/LocalDiningRounded'
import { useMemo } from 'react'
import { usePosStore } from '../state/posStore.js'

function ItemCard({ item, activeOrder, setLineQty, onAdd }) {
  const theme = useTheme()
  const line = activeOrder?.lines?.find((l) => l.itemId === item.id)
  const qty = line ? line.qty : 0

  const handleDecrement = (e) => {
    e.stopPropagation()
    if (line) setLineQty(activeOrder?.id, line.id, qty - 1)
  }

  const handleIncrement = (e) => {
    e.stopPropagation()
    onAdd()
  }
  
  return (
    <Card 
      elevation={0}
      sx={{ 
        width: '100%',
        height: 380, 
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden', 
        borderRadius: '24px',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: qty > 0 ? 'primary.main' : 'divider',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
        opacity: item.isActive ? 1 : 0.6,
        filter: item.isActive ? 'none' : 'grayscale(1)',
        '&:hover': {
          transform: item.isActive ? 'translateY(-8px)' : 'none',
          boxShadow: item.isActive ? `0 20px 40px -12px ${alpha(theme.palette.primary.main, 0.2)}` : 'none',
          borderColor: 'primary.main',
          '& .item-image': {
            transform: 'scale(1.1)',
          }
        }
      }}
    >
      <Box sx={{ position: 'relative', height: 240, minHeight: 240, overflow: 'hidden' }}>
        <Box
          className="item-image"
          sx={{
            height: '100%',
            width: '100%',
            bgcolor: alpha(theme.palette.primary.main, 0.04),
            backgroundImage: item.imageUrl ? `url(${item.imageUrl})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            transition: 'transform 0.5s ease',
          }}
        />
        
        {/* Gradient Overlay for text readability if needed */}
        <Box sx={{ 
          position: 'absolute', 
          bottom: 0, 
          left: 0, 
          right: 0, 
          height: '40%', 
          background: 'linear-gradient(to top, rgba(0,0,0,0.4), transparent)' 
        }} />

        <Chip 
          label={item.isVeg ? 'VEG' : 'NON-VEG'} 
          size="small"
          sx={{ 
            position: 'absolute', 
            top: 12, 
            right: 12, 
            height: 22, 
            fontSize: 10, 
            fontWeight: 800, 
            bgcolor: item.isVeg ? '#10b981' : '#ef4444',
            color: '#fff',
            boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
            border: 'none',
            px: 0.5
          }} 
        />
        
        {qty > 0 && (
          <Box sx={{ 
            position: 'absolute', 
            top: 12, 
            left: 12,
            bgcolor: 'primary.main',
            color: '#fff',
            width: 28,
            height: 28,
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 900,
            fontSize: 14,
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
          }}>
            {qty}
          </Box>
        )}

        {!item.isActive && (
          <Box 
            sx={{ 
              position: 'absolute', 
              inset: 0,
              bgcolor: 'rgba(255,255,255,0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backdropFilter: 'blur(2px)'
            }}
          >
            <Typography variant="button" sx={{ fontWeight: 900, color: 'error.main', bgcolor: '#fff', px: 2, py: 0.5, borderRadius: 2, boxShadow: 2 }}>
              OUT OF STOCK
            </Typography>
          </Box>
        )}
      </Box>
      
      <CardContent sx={{ p: '16px !important', display: 'flex', flexDirection: 'column', height: 140, minHeight: 140, overflow: 'hidden' }}>
        <Typography 
          variant="subtitle1" 
          sx={{ 
            fontWeight: 800, 
            lineHeight: 1.3, 
            color: 'text.primary',
            height: 42, 
            minHeight: 42,
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            fontSize: '1rem'
          }}
        >
          {item.name}
        </Typography>
        
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 98, minHeight: 98, flex: 0 }}>
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', mb: -0.5 }}>
              Price
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary' }}>
              ₹{Number(item.price).toFixed(0)}
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: 'auto', minWidth: 0 }}>
            {qty > 0 ? (
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                bgcolor: alpha(theme.palette.primary.main, 0.1), 
                borderRadius: '12px', 
                p: 0.5,
                gap: 0.5,
                height: 44,
                minHeight: 44
              }}>
                <IconButton 
                  size="small" 
                  onClick={handleDecrement}
                  sx={{ 
                    bgcolor: 'background.paper', 
                    color: 'primary.main',
                    boxShadow: 1,
                    width: 32,
                    height: 32,
                    flex: '0 0 auto',
                    '&:hover': { bgcolor: 'primary.main', color: '#fff' }
                  }}
                >
                  <RemoveRoundedIcon fontSize="small" />
                </IconButton>
                <Typography sx={{ fontWeight: 900, px: 1, color: 'primary.main', minWidth: 20, textAlign: 'center', flex: '0 0 auto' }}>
                  {qty}
                </Typography>
                <IconButton 
                  size="small" 
                  onClick={handleIncrement}
                  sx={{ 
                    bgcolor: 'primary.main', 
                    color: '#fff',
                    boxShadow: 2,
                    width: 32,
                    height: 32,
                    flex: '0 0 auto',
                    '&:hover': { bgcolor: 'primary.dark' }
                  }}
                >
                  <AddRoundedIcon fontSize="small" />
                </IconButton>
              </Box>
            ) : (
              <ButtonBase
                onClick={handleIncrement}
                disabled={!item.isActive}
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: '14px',
                  bgcolor: 'primary.main',
                  color: '#fff',
                  boxShadow: `0 8px 16px ${alpha(theme.palette.primary.main, 0.25)}`,
                  transition: 'all 0.2s',
                  flex: '0 0 auto',
                  '&:hover': { 
                    bgcolor: 'primary.dark', 
                    transform: 'scale(1.05)',
                    boxShadow: `0 12px 20px ${alpha(theme.palette.primary.main, 0.35)}`
                  }
                }}
              >
                <AddRoundedIcon />
              </ButtonBase>
            )}
          </Box>
        </Box>
      </CardContent>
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
  const activeTableId = usePosStore((s) => s.ui.activeTableId)
  const activeOrder = usePosStore((s) => {
    const t = s.tables.find(t => t.id === activeTableId)
    if (!t || !t.activeOrderId) return null
    return s.orders.find(o => o.id === t.activeOrderId)
  })
  const setLineQty = usePosStore((s) => s.actions.setLineQty)

  const visibleItems = useMemo(() => {
    const q = (search || '').trim().toLowerCase()
    return items
      .filter((i) => {
        if (activeCategoryId === 'cat_all') return true
        return i.categoryId === activeCategoryId
      })
      .filter((i) => (!q ? true : i.name.toLowerCase().includes(q)))
  }, [items, activeCategoryId, search])

  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => (a.sort || 0) - (b.sort || 0))
  }, [categories])

  return (
    <Box sx={{ display: 'flex', height: '100%', gap: 3 }}>
      {/* Category Sidebar */}
      <Box
        sx={{
          width: 240,
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <TextField
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Quick search..."
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
            sx: { borderRadius: 3, bgcolor: 'background.default' }
          }}
        />
        
        <Box sx={{ overflow: 'auto', flex: 1, pr: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', ml: 1, mb: 1, display: 'block', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Categories
          </Typography>
          <List sx={{ p: 0 }}>
            {sortedCategories.map((c) => (
              <ListItemButton
                key={c.id}
                selected={c.id === activeCategoryId}
                onClick={() => setActiveCategory(c.id)}
                sx={{ 
                  borderRadius: 3, 
                  mb: 0.5,
                  transition: 'all 0.2s',
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': { bgcolor: 'primary.dark' }
                  }
                }}
              >
                <ListItemText
                  primary={c.name}
                  primaryTypographyProps={{ fontWeight: 700, fontSize: 14 }}
                />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Box>

      {/* Items Grid */}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: { xs: 'flex', md: 'none' }, mb: 1 }}>
          <TextField
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu..."
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" />
                </InputAdornment>
              ),
              sx: { borderRadius: 3 }
            }}
          />
        </Box>
        
        <Box sx={{ flex: 1, overflow: 'auto', pr: 1 }}>
          <Grid container spacing={2.5} sx={{ width: '100%' }}>
            {visibleItems.map((item) => (
              <Grid key={item.id} item xs={12} sm={6} md={4} sx={{ display: 'flex', justifyContent: 'stretch' }}>
                <Box sx={{ width: '100%', display: 'flex', alignItems: 'stretch' }}>
                  <ItemCard 
                    item={item} 
                    activeOrder={activeOrder}
                    setLineQty={setLineQty}
                    onAdd={() => addItem(item.id)} 
                  />
                </Box>
              </Grid>
            ))}
            {visibleItems.length === 0 && (
              <Grid item xs={12}>
                <Box 
                  sx={{ 
                    py: 10, 
                    textAlign: 'center', 
                    bgcolor: 'background.default', 
                    borderRadius: 6,
                    border: '2px dashed',
                    borderColor: 'divider',
                    color: 'text.secondary'
                  }}
                >
                  <LocalDiningRoundedIcon sx={{ fontSize: 48, opacity: 0.2, mb: 2 }} />
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>No items match</Typography>
                  <Typography variant="body2">Try adjusting your category or search query.</Typography>
                </Box>
              </Grid>
            )}
          </Grid>
        </Box>
      </Box>
    </Box>
  )
}

