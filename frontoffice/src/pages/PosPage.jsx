import { Box, Card, Typography, Button, Stack, Tabs, Tab } from '@mui/material'
import { useMemo } from 'react'
import { TablesBoard } from '../pos/TablesBoard.jsx'
import { OrderPanel } from '../pos/OrderPanel.jsx'
import { MenuBrowser } from '../pos/MenuBrowser.jsx'
import ViewQuiltRoundedIcon from '@mui/icons-material/ViewQuiltRounded'
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded'
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded'
import { usePosStore } from '../state/posStore.js'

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

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        gap: 3,
        flexDirection: { xs: 'column', sm: 'row' },
      }}
    >
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
          <Box 
            sx={{ 
              px: 3, 
              py: 2, 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              borderBottom: '1px solid',
              borderColor: 'divider'
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>{title}</Typography>
              <Typography variant="caption" color="text.secondary">
                {orderMode === 'Dine-In' && posView === 'tables'
                  ? 'Overview of all dining tables and their current status'
                  : 'Browse and add items to the current active order'}
              </Typography>
            </Box>
            
            <Stack direction="row" spacing={1.5}>
              <Button
                variant="outlined"
                startIcon={<FilterListRoundedIcon />}
                sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none' }}
              >
                Filter Tables
              </Button>
              <Button
                variant="outlined"
                startIcon={<ViewQuiltRoundedIcon />}
                disabled={orderMode !== 'Dine-In'}
                onClick={() => setPosView('tables')}
                sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none' }}
              >
                Change Table
              </Button>
              <Button
                variant="contained"
                startIcon={<PersonAddRoundedIcon />}
                sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none' }}
              >
                Add Customer
              </Button>
            </Stack>
          </Box>
          
          <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden', p: 3, display: 'flex', flexDirection: 'column' }}>
            {posView === 'tables' ? <TablesBoard /> : <MenuBrowser />}
          </Box>
      </Card>

      <Card
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          width: { xs: '100%', sm: 360, md: 370 },
          minWidth: { sm: 340 },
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
                fontSize: 14,
                transition: 'all 0.2s',
              },
            }}
          >
            <Tab value="Dine-In" label="Dine-In" />
            <Tab value="PickUp" label="PickUp" />
            <Tab value="Delivery" label="Delivery" />
            <Tab value="Quick Bill" label="Fast Bill" />
          </Tabs>
          <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <OrderPanel />
          </Box>
      </Card>
    </Box>
  )
}

