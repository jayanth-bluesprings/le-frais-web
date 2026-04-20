import { Box, Card, Grid, Typography, useTheme, alpha, Button, Stack } from '@mui/material'
import { useMemo } from 'react'
import { TablesBoard } from '../pos/TablesBoard.jsx'
import { OrderPanel } from '../pos/OrderPanel.jsx'
import { MenuBrowser } from '../pos/MenuBrowser.jsx'
import ViewQuiltRoundedIcon from '@mui/icons-material/ViewQuiltRounded'
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded'
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded'
import { usePosStore } from '../state/posStore.js'

export function PosPage() {
  const theme = useTheme()
  const posView = usePosStore((s) => s.ui.posView)
  const setPosView = usePosStore((s) => s.actions.setPosView)
  const orderMode = usePosStore((s) => s.ui.orderMode)
  
  const title = useMemo(() => {
    if (orderMode !== 'Dine-In') return `${orderMode} Order`
    return posView === 'tables' ? 'Select Table' : 'Digital Menu'
  }, [posView, orderMode])

  return (
    <Grid container spacing={3} sx={{ height: 'calc(100vh - 120px)' }}>
      <Grid item xs={12} lg={8} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', flex: 1 }}>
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
                {posView === 'tables'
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
          
          <Box sx={{ flex: 1, overflow: 'hidden', p: 3 }}>
            {posView === 'tables' ? <TablesBoard /> : <MenuBrowser />}
          </Box>
        </Card>
      </Grid>

      <Grid item xs={12} lg={4} sx={{ height: '100%' }}>
        <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <OrderPanel />
        </Card>
      </Grid>
    </Grid>
  )
}

