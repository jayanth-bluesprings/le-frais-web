import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Snackbar,
  Stack,
  Typography,
  useTheme,
  alpha,
  Grid,
} from '@mui/material'
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded'
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded'
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded'
import RequestQuoteRoundedIcon from '@mui/icons-material/RequestQuoteRounded'
import StoreRoundedIcon from '@mui/icons-material/StoreRounded'
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import WifiRoundedIcon from '@mui/icons-material/WifiRounded'
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded'
import ArrowForwardIosRoundedIcon from '@mui/icons-material/ArrowForwardIosRounded'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'

function OpsCard({ title, subtitle, icon, onClick, disabled }) {
  const theme = useTheme()
  
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 4,
        border: '1px solid',
        borderColor: 'divider',
        transition: 'all 0.2s',
        '&:hover': {
          borderColor: 'primary.main',
          bgcolor: alpha(theme.palette.primary.main, 0.02),
          transform: 'translateY(-2px)',
          boxShadow: `0 8px 24px -12px ${alpha(theme.palette.primary.main, 0.2)}`
        }
      }}
    >
      <CardActionArea disabled={disabled} onClick={onClick}>
        <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 3,
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              color: 'primary.main',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0
            }}
          >
            {icon}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1.2, mb: 0.5 }}>
              {title}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }} noWrap>
              {subtitle}
            </Typography>
          </Box>
          <ArrowForwardIosRoundedIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
        </CardContent>
      </CardActionArea>
    </Card>
  )
}

function SectionTitle({ children }) {
  return (
    <Typography 
      variant="caption" 
      sx={{ 
        fontWeight: 900, 
        color: 'text.secondary', 
        textTransform: 'uppercase', 
        letterSpacing: '0.15em',
        mb: 2,
        display: 'block'
      }}
    >
      {children}
    </Typography>
  )
}

export function OperationsPage() {
  const navigate = useNavigate()
  const theme = useTheme()
  const [toast, setToast] = useState('')

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {/* Page Header */}
      <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em' }}>Settings & Operations</Typography>
          <Typography variant="body2" color="text.secondary">Manage menu, staff, customers, and daily operations.</Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            size="large"
            variant="outlined"
            startIcon={<NotificationsRoundedIcon />}
            onClick={() => setToast('Notification broadcast initiated')}
            sx={{
              borderRadius: 3,
              fontWeight: 800,
              textTransform: 'none',
              px: 3
            }}
          >
            Push Alerts
          </Button>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              bgcolor: alpha(theme.palette.success.main, 0.1),
              color: 'success.main',
              borderRadius: 3,
              px: 2.5,
              py: 1,
              border: '1px solid',
              borderColor: alpha(theme.palette.success.main, 0.2)
            }}
          >
            <WifiRoundedIcon sx={{ fontSize: 20 }} />
            <Typography sx={{ fontWeight: 900, fontSize: 14 }}>
              NODE: 192.168.1.40
            </Typography>
          </Box>
        </Stack>
      </Box>

      <Box>
        <SectionTitle>Menu & Catalog</SectionTitle>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <OpsCard
              title="Items Management"
              subtitle="Configure pricing & categories"
              icon={<MenuBookRoundedIcon />}
              onClick={() => navigate('/operations/items')}
            />
          </Grid>
        </Grid>
      </Box>

      <Box>
        <SectionTitle>Account Settlements</SectionTitle>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <OpsCard
              title="Close Day"
              subtitle="Shift started 18:24 yesterday"
              icon={<StoreRoundedIcon />}
              onClick={() => setToast('Day closed successfully')}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <OpsCard
              title="Shift Reconciliation"
              subtitle="Audit current register balance"
              icon={<AccessTimeRoundedIcon />}
              onClick={() => setToast('Shift audited')}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <OpsCard
              title="Expense Ledger"
              subtitle="File and track petty cash"
              icon={<RequestQuoteRoundedIcon />}
              onClick={() => setToast('Expense ledger opened')}
            />
          </Grid>
        </Grid>
      </Box>

      <Box>
        <SectionTitle>Customer Relationship</SectionTitle>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <OpsCard
              title="Customer Database"
              subtitle="Customer history & preferences"
              icon={<PeopleAltRoundedIcon />}
              onClick={() => setToast('CRM database loaded')}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <OpsCard
              title="Credits & Wallets"
              subtitle="Prepaid balance management"
              icon={<AccountBalanceWalletRoundedIcon />}
              onClick={() => setToast('Wallet protocols active')}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <OpsCard
              title="Staff Permissions"
              subtitle="Access control & hierarchy"
              icon={<PersonRoundedIcon />}
              onClick={() => setToast('User hierarchy locked')}
            />
          </Grid>
        </Grid>
      </Box>

      <Snackbar
        open={!!toast}
        autoHideDuration={3000}
        onClose={() => setToast('')}
        message={toast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{
          '& .MuiSnackbarContent-root': {
            borderRadius: 3,
            bgcolor: 'text.primary',
            fontWeight: 800
          }
        }}
      />
    </Box>
  )
}

