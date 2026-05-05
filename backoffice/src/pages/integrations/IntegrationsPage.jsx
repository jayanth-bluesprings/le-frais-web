import { Box, Card, CardContent, Typography, Chip, Button, Divider, Alert } from '@mui/material';
import {
  IntegrationInstructions as IntegIcon,
  OpenInNew as LinkIcon,
  CheckCircle as ConnectedIcon,
} from '@mui/icons-material';
import PageHeader from '../../components/ui/PageHeader.jsx';

const PLATFORMS = [
  { name: 'Swiggy',      color: '#FC8019', bg: '#FFF7F0', status: 'coming_soon', desc: 'Automatic order sync with Swiggy Instamart & Dineout.' },
  { name: 'Zomato',      color: '#E23744', bg: '#FFF0F1', status: 'coming_soon', desc: 'Two-way order integration with Zomato Hyperpure.' },
  { name: 'Dunzo',       color: '#00D37F', bg: '#F0FDF4', status: 'coming_soon', desc: 'Hyperlocal delivery platform integration.' },
  { name: 'EatEasy',     color: '#E74C3C', bg: '#FFF0EE', status: 'coming_soon', desc: 'Order aggregation and menu sync with EatEasy.' },
  { name: 'Deliveroo',   color: '#00CCBC', bg: '#F0FFFD', status: 'coming_soon', desc: 'European delivery giant — future expansion ready.' },
  { name: 'MagicPin',    color: '#7C3AED', bg: '#F5F3FF', status: 'coming_soon', desc: 'Hyperlocal discovery and order management.' },
  { name: 'Careem',      color: '#27AE60', bg: '#F0FDF4', status: 'coming_soon', desc: 'Middle East delivery platform integration.' },
  { name: 'Noon Food',   color: '#FECC02', bg: '#FFFDE7', status: 'coming_soon', desc: 'UAE & Saudi Arabia market expansion.' },
  { name: 'Talabat',     color: '#FF6B00', bg: '#FFF3E0', status: 'coming_soon', desc: 'GCC region delivery platform.' },
  { name: 'Google Food', color: '#4285F4', bg: '#F0F4FF', status: 'coming_soon', desc: 'Google Food Ordering & Reserve with Google.' },
  { name: 'WhatsApp',    color: '#25D366', bg: '#F0FDF4', status: 'coming_soon', desc: 'WhatsApp Business ordering & customer messaging.' },
  { name: 'Rapido',      color: '#FFD700', bg: '#FFFEF0', status: 'coming_soon', desc: 'Last-mile delivery via Rapido Captain network.' },
];

const CATEGORIES = [
  { label: 'Food Delivery', keys: ['Swiggy', 'Zomato', 'Dunzo', 'EatEasy', 'Rapido'] },
  { label: 'International', keys: ['Deliveroo', 'Careem', 'Noon Food', 'Talabat'] },
  { label: 'Marketing & Others', keys: ['MagicPin', 'Google Food', 'WhatsApp'] },
];

function PlatformCard({ platform }) {
  const isConnected = platform.status === 'connected';
  const isComingSoon = platform.status === 'coming_soon';

  return (
    <Card
      sx={{
        height: '100%',
        transition: 'all 0.2s',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <CardContent sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1.5 }}>
          <Box
            sx={{
              width: 48, height: 48, borderRadius: '12px',
              bgcolor: platform.bg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: `1px solid ${platform.color}22`,
            }}
          >
            <Typography sx={{ fontWeight: 800, color: platform.color, fontSize: '0.85rem', lineHeight: 1 }}>
              {platform.name.slice(0, 2).toUpperCase()}
            </Typography>
          </Box>
          <Chip
            label={isConnected ? 'Connected' : isComingSoon ? 'Coming Soon' : 'Not Connected'}
            size="small"
            icon={isConnected ? <ConnectedIcon sx={{ fontSize: '14px !important' }} /> : undefined}
            sx={{
              fontWeight: 600,
              fontSize: '0.7rem',
              bgcolor: isConnected ? '#F0FDF4' : isComingSoon ? '#F8FAFC' : '#FFF7ED',
              color: isConnected ? '#16A34A' : isComingSoon ? '#64748B' : '#F97316',
              border: `1px solid ${isConnected ? '#BBF7D0' : isComingSoon ? '#E2E8F0' : '#FED7AA'}`,
            }}
          />
        </Box>

        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.75 }}>
          {platform.name}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1, fontSize: '0.82rem', lineHeight: 1.5 }}>
          {platform.desc}
        </Typography>

        <Button
          variant={isConnected ? 'contained' : 'outlined'}
          size="small"
          fullWidth
          disabled={isComingSoon}
          endIcon={isConnected ? undefined : <LinkIcon sx={{ fontSize: 14 }} />}
          sx={{
            mt: 2,
            borderRadius: '8px',
            fontWeight: 600,
            ...(isComingSoon && { opacity: 0.5 }),
          }}
        >
          {isConnected ? 'Manage' : isComingSoon ? 'Coming Soon' : 'Connect'}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function IntegrationsPage() {
  return (
    <Box>
      <PageHeader
        title="Third-Party Integrations"
        subtitle="Connect Le Frais with delivery platforms and services"
      />

      <Alert
        severity="info"
        icon={<IntegIcon />}
        sx={{ mb: 3, borderRadius: '10px', '& .MuiAlert-message': { flex: 1 } }}
      >
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Integrations coming soon
        </Typography>
        <Typography variant="body2" color="text.secondary">
          We are actively building integrations with popular food delivery platforms.
          Your menu and orders will sync automatically once connected.
        </Typography>
      </Alert>

      {CATEGORIES.map((cat) => {
        const platforms = PLATFORMS.filter((p) => cat.keys.includes(p.name));
        return (
          <Box key={cat.label} sx={{ mb: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '0.95rem' }}>
                {cat.label}
              </Typography>
              <Divider sx={{ flex: 1 }} />
            </Box>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr', lg: '1fr 1fr 1fr 1fr' },
                gap: 2,
              }}
            >
              {platforms.map((p) => (
                <PlatformCard key={p.name} platform={p} />
              ))}
            </Box>
          </Box>
        );
      })}

      {/* Custom integration */}
      <Card sx={{ bgcolor: '#0F172A', color: '#fff' }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', mb: 0.75 }}>
                Need a custom integration?
              </Typography>
              <Typography variant="body2" sx={{ color: '#94A3B8', maxWidth: 480 }}>
                Have a specific delivery platform or business tool that you want to integrate?
                Contact us and we will build it for you.
              </Typography>
            </Box>
            <Button
              variant="outlined"
              endIcon={<LinkIcon />}
              sx={{
                borderColor: '#334155',
                color: '#94A3B8',
                '&:hover': { borderColor: '#16A34A', color: '#16A34A' },
                borderRadius: '8px',
              }}
            >
              Contact Support
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
