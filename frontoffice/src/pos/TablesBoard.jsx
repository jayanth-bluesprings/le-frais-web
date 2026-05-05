import {
  Box,
  Chip,
  Grid,
  InputAdornment,
  TextField,
  Typography,
  useTheme,
  alpha,
} from '@mui/material'
import ButtonBase            from '@mui/material/ButtonBase'
import { useMemo, useState, useEffect } from 'react'
import { usePosStore }          from '../state/posStore.js'
import SearchRoundedIcon        from '@mui/icons-material/SearchRounded'
import ChairRoundedIcon         from '@mui/icons-material/ChairRounded'
import AccessTimeRoundedIcon    from '@mui/icons-material/AccessTimeRounded'
import CheckCircleRoundedIcon   from '@mui/icons-material/CheckCircleRounded'
import HourglassTopRoundedIcon  from '@mui/icons-material/HourglassTopRounded'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import RestaurantRoundedIcon    from '@mui/icons-material/RestaurantRounded'
import ReceiptLongRoundedIcon   from '@mui/icons-material/ReceiptLongRounded'

// ── Clock hook ────────────────────────────────────────────────────────────────

function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

function formatElapsed(mins) {
  if (mins < 60) return `${mins}m`
  return `${Math.floor(mins / 60)}h ${mins % 60}m`
}

// ── Kitchen-status chip config ─────────────────────────────────────────────────

const KITCHEN_STATUS = {
  PLACED:    { label: 'Waiting',   color: 'info',    Icon: HourglassTopRoundedIcon },
  ACCEPTED:  { label: 'Accepted',  color: 'success', Icon: CheckCircleRoundedIcon },
  CONFIRMED: { label: 'Confirmed', color: 'success', Icon: CheckCircleRoundedIcon },
  PREPARING: { label: 'Preparing', color: 'warning', Icon: LocalFireDepartmentRoundedIcon },
  READY:     { label: 'Ready! 🍽️', color: 'success', Icon: RestaurantRoundedIcon },
}

// ── TableTile ─────────────────────────────────────────────────────────────────

function TableTile({ table, order, now, selected, onSelect }) {
  const theme = useTheme()
  const isRunning   = table.status === 'running'
  const isBilled    = table.status === 'billed'
  const isAvailable = table.status === 'available'

  const elapsedMins = isRunning && order?.createdAt
    ? Math.max(0, Math.floor((now - new Date(order.createdAt)) / 60_000))
    : 0

  const isOverdue = elapsedMins > 60

  const statusColor = isRunning
    ? isOverdue
      ? theme.palette.error.main
      : theme.palette.primary.main
    : isBilled
      ? theme.palette.warning.main
      : theme.palette.success.main

  const statusLabel = isRunning ? 'Running' : isBilled ? 'Billed' : 'Available'

  // Kitchen status from backend polling
  const backendStatus  = order?.backendStatus ?? null
  const kitchenCfg     = backendStatus ? KITCHEN_STATUS[backendStatus] : null
  const showKitchen    = isRunning && kitchenCfg && !['COMPLETED', 'CANCELLED'].includes(backendStatus)
  const isReadyPulse   = backendStatus === 'READY'

  return (
    <ButtonBase
      onClick={onSelect}
      sx={{
        width: '100%',
        display: 'block',
        textAlign: 'left',
        borderRadius: 3,
        overflow: 'hidden',
        transition: 'all 0.2s',
        '&:hover': { transform: 'translateY(-2px)' },
      }}
    >
      <Box
        sx={{
          p: 2,
          height: 120,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          bgcolor: selected
            ? alpha(theme.palette.primary.main, 0.08)
            : isAvailable
              ? 'background.paper'
              : alpha(statusColor, 0.04),
          border: '2px solid',
          borderColor: selected
            ? 'primary.main'
            : isReadyPulse
              ? theme.palette.success.main
              : isRunning
                ? alpha(statusColor, 0.35)
                : isBilled
                  ? alpha(theme.palette.warning.main, 0.35)
                  : 'divider',
          borderRadius: 3,
          boxShadow: selected
            ? `0 6px 16px -4px ${alpha(theme.palette.primary.main, 0.25)}`
            : isReadyPulse
              ? `0 0 0 3px ${alpha(theme.palette.success.main, 0.2)}`
              : 'none',
          transition: 'all 0.25s',
          ...(isReadyPulse && {
            animation: 'readyPulse 1.8s ease-in-out infinite',
            '@keyframes readyPulse': {
              '0%,100%': { boxShadow: `0 0 0 0 ${alpha(theme.palette.success.main, 0.3)}` },
              '50%':     { boxShadow: `0 0 0 6px ${alpha(theme.palette.success.main, 0)}` },
            },
          }),
        }}
      >
        {/* Row 1: table name + status dot + icon */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.1, mb: 0.25 }}>
              {table.name}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box
                sx={{
                  width: 7, height: 7,
                  borderRadius: '50%',
                  bgcolor: statusColor,
                  flexShrink: 0,
                }}
              />
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  color: statusColor,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  fontSize: 10,
                }}
              >
                {statusLabel}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ color: selected ? 'primary.main' : alpha(statusColor, 0.5) }}>
            {isAvailable ? (
              <CheckCircleRoundedIcon sx={{ fontSize: 18 }} />
            ) : isBilled ? (
              <ReceiptLongRoundedIcon sx={{ fontSize: 18 }} />
            ) : (
              <ChairRoundedIcon sx={{ fontSize: 18 }} />
            )}
          </Box>
        </Box>

        {/* Row 2: elapsed time / item count / kitchen status */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.5, flexWrap: 'wrap' }}>
          {isRunning && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <AccessTimeRoundedIcon
                sx={{ fontSize: 13, color: isOverdue ? 'error.main' : 'text.secondary' }}
              />
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  color: isOverdue ? 'error.main' : 'text.secondary',
                  fontSize: 12,
                }}
              >
                {formatElapsed(elapsedMins)}
              </Typography>
            </Box>
          )}

          {order && !showKitchen && (
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: 11 }}>
              {order.lines?.length ?? 0} item{(order.lines?.length ?? 0) !== 1 ? 's' : ''}
            </Typography>
          )}

          {/* Kitchen status chip */}
          {showKitchen && (() => {
            const KIcon = kitchenCfg.Icon
            return (
              <Chip
                icon={<KIcon sx={{ fontSize: '11px !important' }} />}
                label={kitchenCfg.label}
                size="small"
                color={kitchenCfg.color}
                variant={isReadyPulse ? 'filled' : 'outlined'}
                sx={{
                  height: 20,
                  fontSize: 10,
                  fontWeight: 800,
                  '& .MuiChip-label': { px: 0.75 },
                  '& .MuiChip-icon': { ml: 0.5 },
                }}
              />
            )
          })()}
        </Box>
      </Box>
    </ButtonBase>
  )
}

// ── TablesBoard ───────────────────────────────────────────────────────────────

export function TablesBoard() {
  const tables         = usePosStore((s) => s.tables)
  const orders         = usePosStore((s) => s.orders)
  const activeTableId  = usePosStore((s) => s.ui.activeTableId)
  const setActiveTable = usePosStore((s) => s.actions.setActiveTable)
  const setPosView     = usePosStore((s) => s.actions.setPosView)
  const search         = usePosStore((s) => s.ui.search)
  const setSearch      = usePosStore((s) => s.actions.setSearch)
  const now            = useNow(30_000)

  const filtered = useMemo(() => {
    const q = (search || '').trim().toLowerCase()
    if (!q) return tables
    return tables.filter((t) => t.name.toLowerCase().includes(q))
  }, [tables, search])

  const runningCount   = tables.filter((t) => t.status === 'running').length
  const availableCount = tables.filter((t) => t.status === 'available').length
  const readyCount     = tables.filter((t) => {
    if (t.status !== 'running' || !t.activeOrderId) return false
    const o = orders.find((o) => o.id === t.activeOrderId)
    return o?.backendStatus === 'READY'
  }).length

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, flex: 1, minHeight: 0 }}>
      {/* Search + counters */}
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextField
          size="small"
          sx={{ flex: 1, minWidth: 160 }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tables..."
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
            sx: { borderRadius: 3, bgcolor: 'background.default' },
          }}
        />
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Chip
            size="small"
            label={`${runningCount} Running`}
            color="primary"
            variant="outlined"
            sx={{ fontWeight: 700, height: 28 }}
          />
          <Chip
            size="small"
            label={`${availableCount} Free`}
            color="success"
            variant="outlined"
            sx={{ fontWeight: 700, height: 28 }}
          />
          {readyCount > 0 && (
            <Chip
              size="small"
              icon={<RestaurantRoundedIcon sx={{ fontSize: '13px !important' }} />}
              label={`${readyCount} Ready`}
              color="success"
              variant="filled"
              sx={{ fontWeight: 800, height: 28, animation: 'chipPulse 1.5s ease-in-out infinite',
                '@keyframes chipPulse': {
                  '0%,100%': { opacity: 1 },
                  '50%':     { opacity: 0.65 },
                },
              }}
            />
          )}
        </Box>
      </Box>

      {/* Grid */}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5 }}>
        <Grid container spacing={2}>
          {filtered.map((t) => {
            const order = t.activeOrderId
              ? orders.find((o) => o.id === t.activeOrderId)
              : null
            return (
              <Grid key={t.id} size={{ xs: 6, sm: 4, md: 3, xl: 2 }}>
                <TableTile
                  table={t}
                  order={order}
                  now={now}
                  selected={t.id === activeTableId}
                  onSelect={() => {
                    setActiveTable(t.id)
                    setPosView('menu')
                  }}
                />
              </Grid>
            )
          })}

          {filtered.length === 0 && (
            <Grid size={12}>
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <Typography color="text.secondary" sx={{ fontWeight: 600 }}>
                  No tables match your search
                </Typography>
              </Box>
            </Grid>
          )}
        </Grid>
      </Box>
    </Box>
  )
}
