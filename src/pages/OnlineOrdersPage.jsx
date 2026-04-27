import {
  Box,
  Button,
  Chip,
  Grid,
  Typography,
  useTheme,
  alpha,
  Card,
  Stack,
  Divider,
} from '@mui/material'
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { useMemo, useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchOrders, updateOrderStatus } from '../data/api.js'

// Import Google Font specifically for this page
const link = document.createElement('link')
link.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&display=swap'
link.rel = 'stylesheet'
document.head.appendChild(link)

const SERIF_FONT = '"Playfair Display", serif'
const BG_COLOR = '#f9f8f4'
const DARK_BROWN = '#33201c'
const RED = '#b91c1c'
const YELLOW = '#d97706'
const GREEN = '#15803d'

const NEXT_STATE_MAP = {
  'PLACED': { next: 'ACCEPTED', label: 'Accept Order' },
  'ACCEPTED': { next: 'PREPARING', label: 'Start Preparing' },
  'PREPARING': { next: 'READY', label: 'Mark as Ready' },
  'READY': { next: 'COMPLETED', label: 'Complete Order' },
}

function KitchenPulseCard({ activeOrders }) {
  // Calculate average wait time
  const now = new Date()
  let avgWaitMins = 0
  if (activeOrders.length > 0) {
    const totalMins = activeOrders.reduce((sum, o) => {
      const createdTime = o.created_at ? new Date(o.created_at) : now
      return sum + Math.max(0, Math.floor((now - createdTime) / 60000))
    }, 0)
    avgWaitMins = (totalMins / activeOrders.length).toFixed(1)
  }

  // Determine volume status
  let volumeStatus = 'Low Volume'
  let barColor = GREEN
  let fillPercent = '30%'
  
  if (activeOrders.length > 8) {
    volumeStatus = 'High Volume (Peak)'
    barColor = RED
    fillPercent = '95%'
  } else if (activeOrders.length > 3) {
    volumeStatus = 'Moderate Volume'
    barColor = YELLOW
    fillPercent = '65%'
  }

  return (
    <Card 
      elevation={0}
      sx={{ 
        bgcolor: DARK_BROWN,
        color: '#fff',
        borderRadius: '16px',
        overflow: 'hidden',
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <Box sx={{ p: 3, flex: 1, position: 'relative', zIndex: 1 }}>
        <Typography variant="h5" sx={{ fontFamily: SERIF_FONT, fontWeight: 700, mb: 4, letterSpacing: '0.02em' }}>
          Kitchen Pulse
        </Typography>

        <Box sx={{ mb: 4 }}>
          <Typography variant="caption" sx={{ color: alpha('#fff', 0.5), fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Current Load
          </Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, mt: 0.5 }}>
            {volumeStatus}
          </Typography>
          <Box sx={{ height: 4, bgcolor: alpha('#fff', 0.1), mt: 1.5, borderRadius: '4px' }}>
            <Box sx={{ height: '100%', width: fillPercent, bgcolor: barColor, borderRadius: '4px', transition: 'width 0.5s' }} />
          </Box>
        </Box>

        <Box sx={{ mb: 4 }}>
          <Typography variant="caption" sx={{ color: alpha('#fff', 0.5), fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Avg. Ticket Time
          </Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, mt: 0.5 }}>
            {avgWaitMins} Minutes
          </Typography>
        </Box>

        <Box>
          <Typography variant="caption" sx={{ color: alpha('#fff', 0.5), fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Active Orders
          </Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, mt: 0.5 }}>
            {activeOrders.length} in Queue
          </Typography>
        </Box>
      </Box>

      {/* Background Image / Texture at bottom */}
      <Box 
        sx={{ 
          height: 120, 
          width: '100%', 
          backgroundImage: 'url(https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&q=80&w=400&h=200)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: 0.3
        }} 
      />
    </Card>
  )
}

function OrderCard({ order, onAction }) {
  const [now, setNow] = useState(new Date())
  
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  const createdTime = order.created_at ? new Date(order.created_at) : now
  const elapsedMins = Math.max(0, Math.floor((now - createdTime) / 60000))
  
  let urgencyColor = GREEN
  if (elapsedMins > 15) urgencyColor = RED
  else if (elapsedMins > 8) urgencyColor = YELLOW

  const isUrgent = elapsedMins > 15
  const btnColor = isUrgent ? RED : DARK_BROWN
  const formatTime = (mins) => {
    const h = Math.floor(mins / 60).toString().padStart(2, '0')
    const m = (mins % 60).toString().padStart(2, '0')
    return `${h}:${m}`
  }

  const { next, label } = NEXT_STATE_MAP[order.status] || { next: null, label: 'Unknown' }

  return (
    <Card 
      elevation={0}
      sx={{ 
        bgcolor: '#fff', 
        borderRadius: '16px', 
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        boxShadow: '0 8px 24px rgba(0,0,0,0.04)',
        border: '1px solid',
        borderColor: alpha('#000', 0.05),
        borderLeft: `4px solid ${urgencyColor}`,
        overflow: 'visible'
      }}
    >
      <Box sx={{ p: 3, flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Card Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h6" sx={{ fontFamily: SERIF_FONT, fontWeight: 700, color: DARK_BROWN, letterSpacing: '0.02em', mb: 0.5, fontSize: '1.1rem' }}>
              #{order.id.split('-')[0].toUpperCase()}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', mb: 1 }}>
              {order.table_number ? `Table ${order.table_number}` : (order.order_type || 'Takeaway')} 
              {order.customer_name ? ` • ${order.customer_name}` : ''}
            </Typography>
          </Box>
          <Chip 
            icon={<AccessTimeRoundedIcon style={{ fontSize: 14 }} />}
            label={formatTime(elapsedMins)}
            size="small"
            sx={{ 
              bgcolor: alpha(urgencyColor, 0.1), 
              color: urgencyColor, 
              fontWeight: 800, 
              fontFamily: 'monospace',
              fontSize: 13,
              height: 28,
              '& .MuiChip-icon': { color: urgencyColor }
            }}
          />
        </Box>

        {/* Items List */}
        <Stack spacing={2} sx={{ mb: 4, flex: 1 }}>
          {(order.items || []).map((item, idx) => (
            <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Box sx={{ display: 'flex', gap: 1.5 }}>
                <Typography sx={{ fontWeight: 800, color: DARK_BROWN, width: 24 }}>{item.quantity}x</Typography>
                <Typography sx={{ fontWeight: 700, color: '#444' }}>{item.name}</Typography>
              </Box>
              {item.isVeg && (
                <Typography variant="caption" sx={{ color: 'success.main', fontWeight: 700, mt: 0.25, ml: 1 }}>
                  Veg
                </Typography>
              )}
            </Box>
          ))}
          {order.notes && (
            <Box sx={{ borderLeft: `2px solid #f59e0b`, pl: 1.5, mt: 2 }}>
              <Typography variant="caption" sx={{ color: '#d97706', fontWeight: 600, fontStyle: 'italic' }}>
                Note: {order.notes}
              </Typography>
            </Box>
          )}
        </Stack>

        {/* Action Button */}
        <Button
          fullWidth
          variant="contained"
          onClick={() => next && onAction(order.id, next)}
          disabled={!next}
          sx={{ 
            bgcolor: btnColor,
            color: '#fff',
            borderRadius: '8px',
            py: 1.5,
            fontWeight: 700,
            textTransform: 'none',
            fontSize: 15,
            boxShadow: `0 4px 12px ${alpha(btnColor, 0.2)}`,
            '&:hover': {
              bgcolor: alpha(btnColor, 0.9),
              boxShadow: `0 6px 16px ${alpha(btnColor, 0.3)}`,
            }
          }}
        >
          {label}
        </Button>
      </Box>
    </Card>
  )
}

export function OnlineOrdersPage() {
  const queryClient = useQueryClient()
  const [stationFilter, setStationFilter] = useState('All Stations')

  const { data: allOrders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: fetchOrders,
    refetchInterval: 5000,
  })

  const processMutation = useMutation({
    mutationFn: ({ id, status }) => updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    }
  })

  // Filter out completed and cancelled orders for KDS
  const activeOrders = useMemo(() => {
    return allOrders.filter(o => !['COMPLETED', 'CANCELLED'].includes(o.status))
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  }, [allOrders])

  const overdueCount = activeOrders.filter(o => {
    const mins = Math.floor((new Date() - new Date(o.created_at)) / 60000)
    return mins > 15
  }).length

  const completedCount = allOrders.filter(o => o.status === 'COMPLETED').length

  const handleAction = (id, status) => {
    processMutation.mutate({ id, status })
  }

  // Audio & Notification Logic
  const prevCount = useMemo(() => ({ current: activeOrders.length }), [])
  const [audioEnabled, setAudioEnabled] = useState(false)

  useEffect(() => {
    if (activeOrders.length > prevCount.current) {
      // New order detected!
      if (audioEnabled) {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3')
        audio.play().catch(e => console.log('Audio play blocked:', e))
      }
      // You could also trigger a browser notification here if desired
    }
    prevCount.current = activeOrders.length
  }, [activeOrders.length, audioEnabled])

  return (
    <Box sx={{ bgcolor: BG_COLOR, minHeight: 'calc(100vh - 64px)', p: { xs: 2, md: 4 }, m: -3 }}>
      
      {/* Header Section */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', mb: 5, gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontFamily: SERIF_FONT, fontWeight: 700, color: DARK_BROWN, mb: 1, fontSize: '2rem' }}>
            J1. Kitchen Display (KDS)
          </Typography>
          <Stack direction="row" spacing={3} alignItems="center">
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <CheckCircleRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} /> {completedCount} Completed
            </Typography>
            <Typography variant="body2" sx={{ color: RED, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <AccessTimeRoundedIcon fontSize="small" sx={{ color: RED }} /> {overdueCount} Overdue
            </Typography>
            <Chip 
              label={audioEnabled ? "Sound On" : "Sound Off"} 
              onClick={() => setAudioEnabled(!audioEnabled)}
              color={audioEnabled ? "success" : "default"}
              size="small"
              variant={audioEnabled ? "filled" : "outlined"}
              sx={{ fontWeight: 800, ml: 2, cursor: 'pointer' }}
            />
          </Stack>
        </Box>

        <Stack direction="row" spacing={1} sx={{ mt: { xs: 2, sm: 0 } }}>
          {['All Stations', 'Main Kitchen', 'Pastry'].map((station) => (
            <Button
              key={station}
              onClick={() => setStationFilter(station)}
              sx={{
                borderRadius: '24px',
                px: 2.5,
                py: 0.75,
                textTransform: 'none',
                fontWeight: 700,
                color: stationFilter === station ? '#fff' : DARK_BROWN,
                bgcolor: stationFilter === station ? DARK_BROWN : alpha(DARK_BROWN, 0.08),
                '&:hover': {
                  bgcolor: stationFilter === station ? DARK_BROWN : alpha(DARK_BROWN, 0.12),
                }
              }}
            >
              {station}
            </Button>
          ))}
        </Stack>
      </Box>

      {/* Grid Layout */}
      {isLoading ? (
        <Typography variant="h6" sx={{ textAlign: 'center', mt: 10, color: 'text.secondary', fontWeight: 700 }}>
          Loading kitchen queue...
        </Typography>
      ) : activeOrders.length === 0 ? (
        <Box sx={{ textAlign: 'center', mt: 10 }}>
          <Typography variant="h5" sx={{ fontFamily: SERIF_FONT, color: DARK_BROWN, mb: 1 }}>
            All caught up!
          </Typography>
          <Typography sx={{ color: 'text.secondary', fontWeight: 600 }}>
            No active orders in the queue right now.
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {/* We will inject the Pulse Card as the first or second item in the grid, as in the design */}
          <Grid item xs={12} sm={6} md={4} lg={3}>
             <KitchenPulseCard activeOrders={activeOrders} />
          </Grid>
          
          {activeOrders.map(order => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={order.id}>
              <OrderCard order={order} onAction={handleAction} />
            </Grid>
          ))}
        </Grid>
      )}

    </Box>
  )
}


