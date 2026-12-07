import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import LockOutlined from '@mui/icons-material/LockOutlined';
import { useAuth } from '../hooks/useAuth';
import { hasAnyRole } from '../utils/roles';

export function RoleRoute({ allowedRoles, children }) {
  const { activeOrganization } = useAuth();
  const currentRole = activeOrganization?.role;

  if (!hasAnyRole(currentRole, allowedRoles)) {
    return (
      <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
        <Paper elevation={1} sx={{ p: 4, maxWidth: 460, textAlign: 'center' }}>
          <Stack spacing={2} alignItems="center">
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                bgcolor: 'error.light',
                color: 'error.contrastText',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <LockOutlined />
            </Box>
            <Typography variant="h6" fontWeight={700}>
              Access Restricted
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Your current role ({currentRole || 'UNKNOWN'}) does not have permission to view this page.
              Required role: {allowedRoles.join(', ')}.
            </Typography>
            <Button component={RouterLink} to="/dashboard" variant="contained">
              Back to Overview
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }

  return children;
}
