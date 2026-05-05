import { Box, Card, CardContent, Typography, useTheme, alpha, Stack, Button } from '@mui/material'
import { BillsTable } from '../reports/BillsTable.jsx'
import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded'
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded'

export function BillsPage() {
  const theme = useTheme()
  
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>Transaction History</Typography>
          <Typography variant="body2" color="text.secondary">Detailed log of all customer bills and settlements.</Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button 
            variant="outlined" 
            startIcon={<FilterListRoundedIcon />}
            sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none' }}
          >
            Filters
          </Button>
          <Button 
            variant="contained" 
            startIcon={<FileDownloadRoundedIcon />}
            sx={{ borderRadius: 3, fontWeight: 800, textTransform: 'none' }}
          >
            Export Report
          </Button>
        </Stack>
      </Box>

      <Card sx={{ border: 'none', boxShadow: theme.shadows[1] }}>
        <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
          <BillsTable />
        </CardContent>
      </Card>
    </Box>
  )
}

