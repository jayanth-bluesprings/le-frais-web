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
import GridViewRoundedIcon      from '@mui/icons-material/GridViewRounded'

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

function TableTile({ table, order, now, selected, amountText, onSelect }) {
  const theme = useTheme()
  const isRunning   = table.status === 'running'
  const isBilled    = table.status === 'billed'
  const isAvailable = table.status === 'available'

  const elapsedMins = isRunning && order?.createdAt
    ? Math.max(0, Math.floor((now - new Date(order.createdAt)) / 60_000))
    : 0

  const isOverdue = elapsedMins > 60

  const statusLabel = isRunning ? 'Running' : isBilled ? 'Billed' : 'Available'

  // Kitchen status from backend polling
  const backendStatus = order?.backendStatus ?? null
  const kitchenCfg    = backendStatus ? KITCHEN_STATUS[backendStatus] : null
  const showKitchen   = isRunning && kitchenCfg && !['COMPLETED', 'CANCELLED'].includes(backendStatus)
  const isReadyPulse  = backendStatus === 'READY'

  // ── Color scheme per status ────────────────────────────────────────────────
  const bgColor    = isAvailable
    ? '#F0FDF4'
    : isOverdue
      ? '#FEF2F2'
      : isBilled
        ? '#FFFBEB'
        : '#EFF6FF'

  const borderColor = selected
    ? theme.palette.primary.main
    : isReadyPulse
      ? theme.palette.success.main
      : isAvailable
        ? '#BBF7D0'
        : isOverdue
          ? alpha(theme.palette.error.main, 0.4)
          : isBilled
            ? alpha(theme.palette.warning.main, 0.4)
            : alpha(theme.palette.primary.main, 0.4)

  const iconColor = isAvailable
    ? '#16A34A'
    : isOverdue
      ? theme.palette.error.main
      : isBilled
        ? theme.palette.warning.main
        : theme.palette.primary.main

  const statusChipColor = isAvailable
    ? 'success'
    : isOverdue
      ? 'error'
      : isBilled
        ? 'warning'
        : 'primary'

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
          height: 155,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          bgcolor: selected ? alpha(theme.palette.primary.main, 0.08) : bgColor,
          border: '2px solid',
          borderColor,
          borderLeft: selected ? `3px solid ${theme.palette.indigo?.[500] ?? '#6366f1'}` : `2px solid ${borderColor}`,
          borderRadius: 3,
          boxShadow: selected
            ? `0 6px 16px -4px ${alpha(theme.palette.primary.main, 0.25)}`
            : isReadyPulse
              ? `0 0 0 3px ${alpha(theme.palette.success.main, 0.2)}`
              : '0 1px 4px rgba(0,0,0,0.06)',
          transition: 'all 0.25s',
          overflow: 'hidden',
          position: 'relative',
          ...(isReadyPulse && {
            animation: 'readyPulse 1.8s ease-in-out infinite',
            '@keyframes readyPulse': {
              '0%,100%': { boxShadow: `0 0 0 0 ${alpha(theme.palette.success.main, 0.3)}` },
              '50%':     { boxShadow: `0 0 0 6px ${alpha(theme.palette.success.main, 0)}` },
            },
          }),
        }}
      >
        {/* Main content area */}
        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1 }}>
          {/* Row 1: table name + icon */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 900, fontSize: 16, lineHeight: 1.1, mb: 0.4 }}
              >
                {table.name}
              </Typography>
              {/* Status chip */}
              <Chip
                label={statusLabel}
                size="small"
                color={statusChipColor}
                variant={isAvailable ? 'outlined' : 'filled'}
                sx={{
                  height: 22,
                  fontSize: 11,
                  fontWeight: 800,
                  '& .MuiChip-label': { px: 1 },
                }}
              />
            </Box>

            <Box sx={{ color: iconColor }}>
              {isAvailable ? (
                <CheckCircleRoundedIcon sx={{ fontSize: 20 }} />
              ) : isBilled ? (
                <ReceiptLongRoundedIcon sx={{ fontSize: 20 }} />
              ) : (
                <ChairRoundedIcon sx={{ fontSize: 20 }} />
              )}
            </Box>
          </Box>

          {/* Row 2: elapsed time / item count / amount / kitchen status */}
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
                    height: 22,
                    fontSize: 11,
                    fontWeight: 800,
                    '& .MuiChip-label': { px: 0.75 },
                    '& .MuiChip-icon': { ml: 0.5 },
                  }}
                />
              )
            })()}
          </Box>
        </Box>

        {/* Bottom gradient strip — amount display */}
        {isRunning && amountText && (
          <Box
            sx={{
              px: 2,
              py: 0.75,
              background: `linear-gradient(to right, ${alpha(theme.palette.primary.main, 0.08)}, ${alpha(theme.palette.primary.main, 0.04)})`,
              borderTop: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
          >
            <Typography
              variant="caption"
              sx={{
                fontWeight: 900,
                fontSize: 12,
                color: theme.palette.primary.main,
                letterSpacing: '-0.01em',
              }}
            >
              {amountText}
            </Typography>
          </Box>
        )}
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
            variant="filled"
            sx={{ fontWeight: 800, height: 28 }}
          />
          <Chip
            size="small"
            label={`${availableCount} Free`}
            color="success"
            variant="filled"
            sx={{ fontWeight: 800, height: 28 }}
          />
          {readyCount > 0 && (
            <Chip
              size="small"
              icon={<RestaurantRoundedIcon sx={{ fontSize: '13px !important' }} />}
              label={`${readyCount} Ready`}
              color="success"
              variant="filled"
              sx={{
                fontWeight: 800,
                height: 28,
                animation: 'chipPulse 1.5s ease-in-out infinite',
                '@keyframes chipPulse': {
                  '0%,100%': { opacity: 1 },
                  '50%':     { opacity: 0.65 },
                },
              }}
            />
          )}
        </Box>
      </Box>

      {/* Floor Plan section title + Grid */}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <GridViewRoundedIcon sx={{ fontSize: 15, color: 'text.disabled' }} />
          <Typography
            variant="caption"
            sx={{
              fontWeight: 800,
              color: 'text.secondary',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              fontSize: 10,
            }}
          >
            Floor Plan
          </Typography>
        </Box>

        <Grid container spacing={2}>
          {filtered.map((t) => {
            const order = t.activeOrderId
              ? orders.find((o) => o.id === t.activeOrderId)
              : null

            // Compute order total for the amount strip
            const lineTotal = order?.lines?.reduce((s, l) => s + (l.price ?? 0) * (l.qty ?? 0), 0) ?? 0
            const amountText = lineTotal > 0
              ? `₹${lineTotal.toLocaleString('en-IN')}`
              : null

            return (
              <Grid key={t.id} size={{ xs: 6, sm: 4, md: 3, xl: 2 }}>
                <TableTile
                  table={t}
                  order={order}
                  now={now}
                  selected={t.id === activeTableId}
                  amountText={amountText}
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
