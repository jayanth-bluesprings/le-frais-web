import { createTheme } from '@mui/material/styles'

export const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#6366f1', // Indigo 500
      light: '#818cf8',
      dark: '#4f46e5',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#f59e0b', // Amber 500
      light: '#fbbf24',
      dark: '#d97706',
    },
    background: {
      default: '#F1F5F9',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#0f172a',
      secondary: '#64748b',
    },
    success: {
      main: '#10b981',
      light: '#6ee7b7',
      dark: '#059669',
      contrastText: '#ffffff',
    },
    error: {
      main: '#ef4444',
      light: '#fca5a5',
      dark: '#dc2626',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#f59e0b',
      light: '#fcd34d',
      dark: '#d97706',
      contrastText: '#ffffff',
    },
    info: {
      main: '#06b6d4',
      light: '#67e8f9',
      dark: '#0891b2',
      contrastText: '#ffffff',
    },
    divider: 'rgba(0, 0, 0, 0.06)',
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: '"Outfit", "Inter", "system-ui", sans-serif',
    h1: { fontWeight: 800, letterSpacing: '-0.02em' },
    h2: { fontWeight: 800, letterSpacing: '-0.02em' },
    h3: { fontWeight: 800, letterSpacing: '-0.02em' },
    h4: { fontWeight: 800, letterSpacing: '-0.01em' },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 600 },
    body1: { lineHeight: 1.6 },
    body2: { lineHeight: 1.6 },
    button: { textTransform: 'none', fontWeight: 700, letterSpacing: '0.01em' },
  },
  shadows: [
    'none',
    // Level 1 — subtle lift, cards at rest
    '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
    // Level 2 — hovered cards, dropdowns
    '0 4px 8px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.05)',
    // Level 3 — modals, popovers
    '0 8px 16px rgba(0,0,0,0.08), 0 4px 8px rgba(0,0,0,0.06)',
    // Level 4 — floating action elements
    '0 16px 32px rgba(0,0,0,0.10), 0 6px 12px rgba(0,0,0,0.07)',
    // Level 5 — dialogs, overlays
    '0 24px 48px rgba(0,0,0,0.12), 0 10px 20px rgba(0,0,0,0.08)',
    // Levels 6-24 — progressively deeper, rarely used
    '0 28px 56px rgba(0,0,0,0.13), 0 12px 24px rgba(0,0,0,0.09)',
    '0 32px 64px rgba(0,0,0,0.14), 0 14px 28px rgba(0,0,0,0.10)',
    '0 36px 72px rgba(0,0,0,0.15), 0 16px 32px rgba(0,0,0,0.10)',
    '0 40px 80px rgba(0,0,0,0.15), 0 18px 36px rgba(0,0,0,0.11)',
    '0 44px 88px rgba(0,0,0,0.16), 0 20px 40px rgba(0,0,0,0.11)',
    '0 48px 96px rgba(0,0,0,0.16), 0 22px 44px rgba(0,0,0,0.12)',
    '0 52px 104px rgba(0,0,0,0.17), 0 24px 48px rgba(0,0,0,0.12)',
    '0 56px 112px rgba(0,0,0,0.17), 0 26px 52px rgba(0,0,0,0.13)',
    '0 60px 120px rgba(0,0,0,0.18), 0 28px 56px rgba(0,0,0,0.13)',
    '0 64px 128px rgba(0,0,0,0.18), 0 30px 60px rgba(0,0,0,0.14)',
    '0 68px 136px rgba(0,0,0,0.19), 0 32px 64px rgba(0,0,0,0.14)',
    '0 72px 144px rgba(0,0,0,0.19), 0 34px 68px rgba(0,0,0,0.15)',
    '0 76px 152px rgba(0,0,0,0.20), 0 36px 72px rgba(0,0,0,0.15)',
    '0 80px 160px rgba(0,0,0,0.20), 0 38px 76px rgba(0,0,0,0.16)',
    '0 84px 168px rgba(0,0,0,0.21), 0 40px 80px rgba(0,0,0,0.16)',
    '0 88px 176px rgba(0,0,0,0.21), 0 42px 84px rgba(0,0,0,0.17)',
    '0 92px 184px rgba(0,0,0,0.22), 0 44px 88px rgba(0,0,0,0.17)',
    '0 96px 192px rgba(0,0,0,0.22), 0 46px 92px rgba(0,0,0,0.18)',
    '0 100px 200px rgba(0,0,0,0.23), 0 48px 96px rgba(0,0,0,0.18)',
  ],
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          scrollbarWidth: 'thin',
          scrollbarColor: '#CBD5E1 transparent',
          '&::-webkit-scrollbar': { width: '6px', height: '6px' },
          '&::-webkit-scrollbar-track': { background: 'transparent' },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: '#CBD5E1',
            borderRadius: '10px',
            '&:hover': { backgroundColor: '#94A3B8' },
          },
        },
        html: {
          WebkitTextSizeAdjust: '100%',
        },
        '#root': {
          minWidth: 0,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
          color: '#0f172a',
          boxShadow: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          padding: '8px 18px',
          borderRadius: 10,
          transition: 'all 0.18s ease-in-out',
        },
        contained: {
          boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
          '&:hover': {
            boxShadow: '0 4px 8px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.05)',
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'translateY(0)',
          },
        },
        outlined: {
          borderColor: 'rgba(0,0,0,0.12)',
          '&:hover': { borderColor: 'rgba(0,0,0,0.22)' },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: '1px solid rgba(0, 0, 0, 0.06)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
          borderRadius: 16,
          transition: 'box-shadow 0.18s ease, transform 0.18s ease',
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          '&:last-child': { paddingBottom: 16 },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { borderRadius: 16 },
        elevation1: {
          boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        },
        elevation2: {
          boxShadow: '0 4px 8px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.05)',
        },
        elevation3: {
          boxShadow: '0 8px 16px rgba(0,0,0,0.08), 0 4px 8px rgba(0,0,0,0.06)',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
          fontSize: 12,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          fontSize: 13,
          borderColor: 'rgba(0,0,0,0.05)',
          padding: '10px 16px',
          whiteSpace: 'nowrap',
          '@media (max-width:600px)': {
            padding: '9px 12px',
            fontSize: 12,
          },
        },
        head: {
          fontWeight: 600,
          fontSize: 13,
          color: '#64748b',
          backgroundColor: '#F8FAFC',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        },
      },
    },
    MuiTable: {
      styleOverrides: {
        root: {
          minWidth: 680,
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          width: '100%',
          maxWidth: '100%',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          margin: 16,
          maxWidth: 'calc(100% - 32px)',
          '@media (max-width:600px)': {
            margin: 8,
            maxWidth: 'calc(100% - 16px)',
            width: 'calc(100% - 16px)',
            maxHeight: 'calc(100% - 16px)',
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:hover': { backgroundColor: 'rgba(99,102,241,0.03)' },
          '&:last-child td': { borderBottom: 0 },
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          margin: '2px 8px',
          transition: 'all 0.18s ease',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 10,
            '& fieldset': { borderColor: 'rgba(0,0,0,0.12)' },
            '&:hover fieldset': { borderColor: 'rgba(0,0,0,0.22)' },
          },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 8,
          fontSize: 12,
          fontWeight: 600,
          backgroundColor: '#0F172A',
          padding: '6px 10px',
        },
        arrow: { color: '#0F172A' },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: { borderColor: 'rgba(0,0,0,0.06)' },
      },
    },
  },
})
