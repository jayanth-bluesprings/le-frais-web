import { Box, Grid, TextField, Typography, useTheme, alpha, InputAdornment, ButtonBase } from '@mui/material'
import { useMemo } from 'react'
import { usePosStore } from '../state/posStore.js'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import ChairRoundedIcon from '@mui/icons-material/ChairRounded'
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'

function TableTile({ table, selected, onSelect }) {
  const theme = useTheme()
  const isRunning = table.status === 'running'
  const isBilled = table.status === 'billed'
  
  const statusColor = isRunning 
    ? theme.palette.primary.main 
    : isBilled 
      ? theme.palette.warning.main 
      : theme.palette.text.secondary

  return (
    <ButtonBase
      onClick={onSelect}
      sx={{
        width: '100%',
        display: 'block',
        textAlign: 'left',
        borderRadius: 4,
        overflow: 'hidden',
        transition: 'all 0.2s',
        '&:hover': {
          transform: 'translateY(-2px)',
        }
      }}
    >
      <Box
        sx={{
          p: 2,
          height: 100,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          bgcolor: selected ? alpha(theme.palette.primary.main, 0.08) : 'background.paper',
          border: '2px solid',
          borderColor: selected ? 'primary.main' : isRunning ? alpha(theme.palette.primary.main, 0.2) : 'divider',
          borderRadius: 4,
          boxShadow: selected ? `0 8px 16px -4px ${alpha(theme.palette.primary.main, 0.2)}` : 'none',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1 }}>{table.name}</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: statusColor, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {table.status}
            </Typography>
          </Box>
          <ChairRoundedIcon sx={{ color: selected ? 'primary.main' : alpha(statusColor, 0.4), fontSize: 20 }} />
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {isRunning && (
            <>
              <AccessTimeRoundedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>12 mins</Typography>
            </>
          )}
        </Box>
      </Box>
    </ButtonBase>
  )
}

export function TablesBoard() {
  const tables = usePosStore((s) => s.tables)
  const activeTableId = usePosStore((s) => s.ui.activeTableId)
  const setActiveTable = usePosStore((s) => s.actions.setActiveTable)
  const setPosView = usePosStore((s) => s.actions.setPosView)
  const search = usePosStore((s) => s.ui.search)
  const setSearch = usePosStore((s) => s.actions.setSearch)

  const filtered = useMemo(() => {
    const q = (search || '').trim().toLowerCase()
    if (!q) return tables
    return tables.filter((t) => t.name.toLowerCase().includes(q))
  }, [tables, search])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, height: '100%' }}>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          size="small"
          fullWidth
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tables by name or number..."
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
            sx: { borderRadius: 3, bgcolor: 'background.default' }
          }}
        />
      </Box>
      
      <Box sx={{ flex: 1, overflow: 'auto', pr: 1 }}>
        <Grid container spacing={2}>
          {filtered.map((t) => (
            <Grid key={t.id} item xs={6} sm={4} md={3} xl={2.4}>
              <TableTile
                table={t}
                selected={t.id === activeTableId}
                onSelect={() => {
                  setActiveTable(t.id)
                  setPosView('menu')
                }}
              />
            </Grid>
          ))}
          {filtered.length === 0 && (
            <Grid item xs={12}>
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <Typography color="text.secondary" sx={{ fontWeight: 600 }}>No tables found matching your search</Typography>
              </Box>
            </Grid>
          )}
        </Grid>
      </Box>
    </Box>
  )
}

