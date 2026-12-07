import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Box, Container, Toolbar } from '@mui/material';
import { useAuth } from '../../hooks/useAuth';
import { CreateOrganizationDialog } from '../../features/organization/CreateOrganizationDialog';
import { DRAWER_WIDTH, Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppLayout() {
  const { activeOrganization } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOrgOpen, setCreateOrgOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Topbar
        onMenuToggle={() => setMobileOpen((prev) => !prev)}
        onOpenCreateOrg={() => setCreateOrgOpen(true)}
      />

      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          minWidth: 0,
        }}
      >
        <Toolbar />
        <Container maxWidth="lg" sx={{ py: 3.5 }}>
          <Outlet key={activeOrganization?.organizationId || 'default-org'} />
        </Container>
      </Box>

      <CreateOrganizationDialog
        open={createOrgOpen}
        onClose={() => setCreateOrgOpen(false)}
      />
    </Box>
  );
}
