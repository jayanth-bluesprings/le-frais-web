/**
 * OrderModeSelectionPage
 *
 * Public (no-auth) page shown when a customer scans the café entrance QR.
 * URL: /order?mode=select
 *
 * Shows Dine In / Take Away choice and redirects the customer to the ordering
 * flow with the chosen mode in the URL.
 *
 * Design: dark green (#0F2A1A) background, green (#1E5C3A) cards, cream (#F4F2EC) text.
 */

import { useSearchParams } from 'react-router-dom';
import { Box, ButtonBase, Typography, alpha } from '@mui/material';
import {
  Restaurant as DineInIcon,
  ShoppingBag as TakeAwayIcon,
} from '@mui/icons-material';

const BG        = '#0F2A1A';
const GREEN     = '#1E5C3A';
const GREEN_MID = '#2a7a4f';
const CREAM     = '#F4F2EC';

const MODES = [
  {
    key: 'dinein',
    label: 'Dine In',
    desc: 'Sit down and enjoy',
    icon: DineInIcon,
  },
  {
    key: 'takeaway',
    label: 'Take Away',
    desc: 'Order and collect',
    icon: TakeAwayIcon,
  },
];

function ModeCard({ mode, onSelect }) {
  const Icon = mode.icon;
  return (
    <ButtonBase
      onClick={() => onSelect(mode.key)}
      sx={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
        p: { xs: 4, sm: 5 },
        borderRadius: 4,
        bgcolor: GREEN,
        border: `2px solid ${alpha(CREAM, 0.15)}`,
        color: CREAM,
        transition: 'all 0.18s ease',
        '&:hover, &:focus-visible': {
          bgcolor: GREEN_MID,
          border: `2px solid ${alpha(CREAM, 0.4)}`,
          transform: 'translateY(-4px)',
          boxShadow: `0 16px 40px -12px ${alpha('#000', 0.5)}`,
        },
        '&:active': {
          transform: 'translateY(0)',
        },
      }}
    >
      <Box sx={{
        width: 80, height: 80,
        borderRadius: '50%',
        bgcolor: alpha(CREAM, 0.1),
        border: `2px solid ${alpha(CREAM, 0.2)}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon sx={{ fontSize: 40, color: CREAM }} />
      </Box>

      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: CREAM, mb: 0.5 }}>
          {mode.label}
        </Typography>
        <Typography variant="body2" sx={{ color: alpha(CREAM, 0.65) }}>
          {mode.desc}
        </Typography>
      </Box>
    </ButtonBase>
  );
}

export default function OrderModeSelectionPage() {
  const [, setSearchParams] = useSearchParams();

  const handleSelect = (modeKey) => {
    // Navigate to the ordering app with the mode set.
    // The PUBLIC_APP_URL points to the same origin, so we use relative navigation.
    // Replace the current history entry so "back" doesn't loop here.
    const menuUrl = new URL('/menu', window.location.origin);
    menuUrl.searchParams.set('orderMode', modeKey);
    window.location.replace(menuUrl.toString());
  };

  return (
    <Box sx={{
      minHeight: '100dvh',
      bgcolor: BG,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      px: 3,
      py: 6,
    }}>
      {/* Branding */}
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Box sx={{
          width: 72, height: 72,
          borderRadius: '20px',
          bgcolor: GREEN,
          border: `2px solid ${alpha(CREAM, 0.2)}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          mx: 'auto',
          mb: 3,
        }}>
          <DineInIcon sx={{ fontSize: 36, color: CREAM }} />
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 900, color: CREAM, mb: 1 }}>
          Le Frais
        </Typography>
        <Typography
          variant="subtitle1"
          sx={{ color: alpha(CREAM, 0.6), fontWeight: 400, letterSpacing: '0.05em' }}
        >
          How would you like to order?
        </Typography>
      </Box>

      {/* Mode cards */}
      <Box sx={{
        width: '100%',
        maxWidth: 520,
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
        gap: 2.5,
      }}>
        {MODES.map((mode) => (
          <ModeCard key={mode.key} mode={mode} onSelect={handleSelect} />
        ))}
      </Box>

      <Typography
        variant="caption"
        sx={{ mt: 6, color: alpha(CREAM, 0.35), textAlign: 'center' }}
      >
        Scan any table QR to place a dine-in order directly at your seat.
      </Typography>
    </Box>
  );
}
