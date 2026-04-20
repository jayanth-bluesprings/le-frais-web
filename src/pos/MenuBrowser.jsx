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
      variant="outlined" 
      sx={{ 
        height: '100%', 
        overflow: 'hidden', 
        transition: 'all 0.2s',
        opacity: item.isActive ? 1 : 0.6,
        filter: item.isActive ? 'none' : 'grayscale(1)',
        pointerEvents: item.isActive ? 'auto' : 'none',
        '&:hover': {
          transform: item.isActive ? 'translateY(-4px)' : 'none',
          boxShadow: item.isActive ? `0 12px 24px -8px ${alpha(theme.palette.primary.main, 0.15)}` : 'none',
          borderColor: item.isActive ? 'primary.main' : 'divider'
        }
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <Box
          sx={{
            height: 120,
            bgcolor: alpha(theme.palette.primary.main, 0.04),
            backgroundImage: item.imageUrl ? `url(${item.imageUrl})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <Chip 
          label={item.isVeg ? 'VEG' : 'NON-VEG'} 
          size="small"
          sx={{ 
            position: 'absolute', 
            top: 8, 
            right: 8, 
            height: 20, 
            fontSize: 9, 
            fontWeight: 900, 
            bgcolor: alpha(item.isVeg ? '#10b981' : '#ef4444', 0.9),
            color: '#fff',
            backdropFilter: 'blur(4px)',
            border: 'none'
          }} 
        />
        {!item.isActive && (
          <Box 
            sx={{ 
              position: 'absolute', 
              top: '50%', 
              left: '50%', 
              transform: 'translate(-50%, -50%)',
              bgcolor: 'background.paper',
              px: 1.5,
              py: 0.5,
              borderRadius: 2,
              border: '2px solid',
              borderColor: 'error.main',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 900, color: 'error.main', letterSpacing: '0.05em' }}>
              OUT OF STOCK
            </Typography>
          </Box>
        )}
      </Box>
      
      <CardContent sx={{ p: 2, pb: '16px !important' }}>
        <Typography 
          variant="subtitle1" 
          sx={{ 
            fontWeight: 800, 
            lineHeight: 1.2, 
            mb: 0.5, 
            height: 40, 
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical'
          }}
        >
          {item.name}
        </Typography>
        
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 900, color: 'primary.main' }}>
            ₹{Number(item.price).toFixed(0)}
          </Typography>
          
          {qty > 0 && item.isActive ? (
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              bgcolor: 'primary.main', 
              color: '#fff', 
              borderRadius: 2, 
              height: 36, 
              overflow: 'hidden',
              boxShadow: `0 4px 10px ${alpha(theme.palette.primary.main, 0.3)}`
            }}>
              <ButtonBase 
                onClick={handleDecrement} 
                sx={{ width: 36, height: 36, '&:hover': { bgcolor: 'primary.dark' }, transition: 'all 0.2s' }}
              >
                <RemoveRoundedIcon fontSize="small" />
              </ButtonBase>
              <Typography sx={{ fontWeight: 900, px: 0.5, minWidth: 24, textAlign: 'center', fontSize: 14 }}>
                {qty}
              </Typography>
              <ButtonBase 
                onClick={handleIncrement} 
                sx={{ width: 36, height: 36, '&:hover': { bgcolor: 'primary.dark' }, transition: 'all 0.2s' }}
              >
                <AddRoundedIcon fontSize="small" />
              </ButtonBase>
            </Box>
          ) : (
            <ButtonBase
              onClick={handleIncrement}
              disabled={!item.isActive}
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2,
                bgcolor: item.isActive ? 'primary.main' : 'action.disabledBackground',
                color: item.isActive ? '#fff' : 'action.disabled',
                transition: 'all 0.2s',
                '&:hover': { bgcolor: item.isActive ? 'primary.dark' : 'action.disabledBackground', transform: item.isActive ? 'scale(1.1)' : 'none' }
              }}
            >
              <AddRoundedIcon fontSize="small" />
            </ButtonBase>
          )}
        </Box>
      </CardContent>
    </Card>
  )
}

export function MenuBrowser() {
  const theme = useTheme()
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
          <Grid container spacing={2}>
            {visibleItems.map((item) => (
              <Grid key={item.id} item xs={12} sm={6} md={4} xl={3}>
                <ItemCard 
                  item={item} 
                  activeOrder={activeOrder}
                  setLineQty={setLineQty}
                  onAdd={() => addItem(item.id)} 
                />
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

