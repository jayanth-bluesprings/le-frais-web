import { Box, Card, Typography, Button, Stack, Tabs, Tab } from '@mui/material'
import { useMemo } from 'react'
import { TablesBoard } from '../pos/TablesBoard.jsx'
import { OrderPanel } from '../pos/OrderPanel.jsx'
import { MenuBrowser } from '../pos/MenuBrowser.jsx'
import ViewQuiltRoundedIcon from '@mui/icons-material/ViewQuiltRounded'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import TableRestaurantRoundedIcon from '@mui/icons-material/TableRestaurantRounded'
import ShoppingBagRoundedIcon from '@mui/icons-material/ShoppingBagRounded'
import DeliveryDiningRoundedIcon from '@mui/icons-material/DeliveryDiningRounded'
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded'
import { usePosStore } from '../state/posStore.js'

const MODE_CONFIG = {
  'Dine-In':    { icon: <TableRestaurantRoundedIcon sx={{ fontSize: 16 }} />, label: 'Dine-In',   emoji: '🍽' },
  'PickUp':     { icon: <ShoppingBagRoundedIcon     sx={{ fontSize: 16 }} />, label: 'PickUp',    emoji: '🛍' },
  'Delivery':   { icon: <DeliveryDiningRoundedIcon  sx={{ fontSize: 16 }} />, label: 'Delivery',  emoji: '🛵' },
  'Quick Bill': { icon: <FlashOnRoundedIcon         sx={{ fontSize: 16 }} />, label: 'Fast Bill', emoji: '⚡' },
}

const MODE_BADGE_COLOR = {
  'Dine-In':    { bg: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)', color: '#fff' },
  'PickUp':     { bg: 'linear-gradient(135deg, #0ea5e9 0%, #38bdf8 100%)', color: '#fff' },
  'Delivery':   { bg: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)', color: '#fff' },
  'Quick Bill': { bg: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)', color: '#fff' },
}

export function PosPage() {
  const posView = usePosStore((s) => s.ui.posView)
  const setPosView = usePosStore((s) => s.actions.setPosView)
  const orderMode = usePosStore((s) => s.ui.orderMode)
  const setOrderMode = usePosStore((s) => s.actions.setOrderMode)

  const handleOrderModeChange = (newMode) => {
    setOrderMode(newMode)
    if (newMode === 'Dine-In') {
      setPosView('tables')
    } else {
      setPosView('menu')
    }
  }

  const title = useMemo(() => {
    if (orderMode !== 'Dine-In') return `${orderMode} Order`
    return posView === 'tables' ? 'Select Table' : 'Digital Menu'
  }, [posView, orderMode])

  const modeConf = MODE_CONFIG[orderMode]
  const badgeConf = MODE_BADGE_COLOR[orderMode]
  const showBackBtn = posView === 'menu' && orderMode === 'Dine-In'

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        gap: { xs: 2, md: 3 },
        flexDirection: { xs: 'column', lg: 'row' },
        minHeight: 0,
      }}
    >
      {/* ── Left panel ── */}
      <Card sx={{ height: { xs: 'auto', lg: '100%' }, minHeight: { xs: 520, lg: 0 }, display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
        <Box
          sx={{
            px: { xs: 2, sm: 3 },
            py: { xs: 1.5, sm: 2 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid',
            borderColor: 'divider',
            gap: 2,
            flexWrap: 'wrap',
          }}
        >
          {/* Title + mode badge */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25, flexWrap: 'wrap' }}>
                <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                  {title}
                </Typography>
                {/* Gradient mode badge */}
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.4,
                    px: 1,
                    py: 0.35,
                    borderRadius: 2,
                    background: badgeConf.bg,
                    color: badgeConf.color,
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: '0.02em',
                    lineHeight: 1,
                    userSelect: 'none',
                  }}
                >
                  <span style={{ fontSize: 12 }}>{modeConf.emoji}</span>
                  {modeConf.label}
                </Box>
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                {orderMode === 'Dine-In' && posView === 'tables'
                  ? 'Overview of all dining tables and their current status'
                  : 'Browse and add items to the current active order'}
              </Typography>
            </Box>
          </Box>

          {/* Back to Tables button — only shown in menu view while in Dine-In mode */}
          {showBackBtn && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 16 }} />}
              onClick={() => setPosView('tables')}
              sx={{
                borderRadius: 3,
                fontWeight: 800,
                textTransform: 'none',
                fontSize: 13,
                px: 2,
                borderColor: 'divider',
                color: 'text.secondary',
                '&:hover': {
                  borderColor: 'primary.main',
                  color: 'primary.main',
                  bgcolor: 'primary.50',
                },
              }}
            >
              Tables
            </Button>
          )}
        </Box>

        <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden', p: { xs: 1.5, sm: 2, md: 3 }, display: 'flex', flexDirection: 'column' }}>
          {posView === 'tables' ? <TablesBoard /> : <MenuBrowser />}
        </Box>
      </Card>

      {/* ── Right panel ── */}
      <Card
        sx={{
          height: { xs: 'auto', lg: '100%' },
          minHeight: { xs: 520, lg: 0 },
          display: 'flex',
          flexDirection: 'column',
          width: { xs: '100%', lg: 370 },
          minWidth: 0,
          flexShrink: 0,
        }}
      >
        <Tabs
          value={orderMode}
          onChange={(_, v) => handleOrderModeChange(v)}
          variant="fullWidth"
          sx={{
            minHeight: 52,
            borderBottom: '1px solid',
            borderColor: 'divider',
            '& .MuiTabs-indicator': {
              height: 3,
              borderTopLeftRadius: 3,
              borderTopRightRadius: 3,
            },
            '& .MuiTab-root': {
              minHeight: 52,
              fontWeight: 800,
              textTransform: 'none',
              fontSize: { xs: 11, sm: 13 },
              transition: 'all 0.2s',
              gap: { xs: 0.25, sm: 0.5 },
              // tighten padding so icons + text fit at 4 tabs
              px: { xs: 0.25, sm: 0.5 },
              minWidth: 0,
            },
          }}
        >
          <Tab
            value="Dine-In"
            label="Dine-In"
            icon={<TableRestaurantRoundedIcon sx={{ fontSize: 16 }} />}
            iconPosition="start"
          />
          <Tab
            value="PickUp"
            label="PickUp"
            icon={<ShoppingBagRoundedIcon sx={{ fontSize: 16 }} />}
            iconPosition="start"
          />
          <Tab
            value="Delivery"
            label="Delivery"
            icon={<DeliveryDiningRoundedIcon sx={{ fontSize: 16 }} />}
            iconPosition="start"
          />
          <Tab
            value="Quick Bill"
            label="Fast Bill"
            icon={<FlashOnRoundedIcon sx={{ fontSize: 16 }} />}
            iconPosition="start"
          />
        </Tabs>

        <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <OrderPanel />
        </Box>
      </Card>
    </Box>
  )
}
