import { Box, Drawer } from '@mui/material';
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

const SIDEBAR_W = 260;

export default function Shell() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default', overflow: 'hidden' }}>
      <Sidebar width={SIDEBAR_W} />
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        PaperProps={{
          sx: {
            width: SIDEBAR_W,
            maxWidth: '86vw',
            bgcolor: 'transparent',
            border: 0,
          },
        }}
        sx={{ display: { xs: 'block', md: 'none' } }}
      >
        <Sidebar width={SIDEBAR_W} variant="temporary" onNavigate={() => setMobileOpen(false)} />
      </Drawer>
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
        <Topbar sidebarWidth={SIDEBAR_W} onMenuClick={() => setMobileOpen(true)} />
        <Box
          component="main"
          sx={{
            flex: 1,
            overflow: 'auto',
            minWidth: 0,
            p: { xs: 1.5, sm: 2.5, lg: 3 },
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
