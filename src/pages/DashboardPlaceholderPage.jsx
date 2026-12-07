import { Box, Button, Chip, Container, Divider, Paper, Stack, Typography } from '@mui/material';
import { LogoutOutlined } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export function DashboardPlaceholderPage() {
  const { user, activeOrganization, logout } = useAuth();
  const toast = useToast();

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out');
  };

  return (
    <Box sx={{ minHeight: '100vh', py: 6 }}>
      <Container maxWidth="md">
        <Paper elevation={1} sx={{ p: 4 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
              <Box>
                <Typography variant="h5" fontWeight={700}>
                  Welcome, {user?.fullName}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {user?.email}
                </Typography>
              </Box>
              <Button
                variant="outlined"
                color="inherit"
                startIcon={<LogoutOutlined />}
                onClick={handleLogout}
              >
                Sign Out
              </Button>
            </Stack>

            <Divider />

            <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
              <Typography variant="body2" color="text.secondary">
                Active Organization:
              </Typography>
              <Chip label={activeOrganization?.name || 'N/A'} color="primary" />
              <Chip label={`Role: ${activeOrganization?.role || 'N/A'}`} variant="outlined" />
              <Chip label={`Currency: ${activeOrganization?.baseCurrency || 'USD'}`} variant="outlined" />
            </Stack>

            <Typography variant="body2" color="text.secondary">
              Authentication and protected routing are active. Phase 5 will add the full SaaS Sidebar,
              Topbar, Organization Management, User Role Management, and Audit Logs.
            </Typography>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
