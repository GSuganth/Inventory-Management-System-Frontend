import { useState } from 'react';
import { Link as RouterLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Box, Container, Link, Paper, Stack, Typography } from '@mui/material';
import { Inventory2Outlined } from '@mui/icons-material';
import { LoginForm } from '../features/auth/LoginForm';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { parseApiError } from '../utils/errorParser';

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const from = location.state?.from?.pathname || '/dashboard';

  const handleLogin = async (values) => {
    setServerError('');
    try {
      await login(values);
      toast.success('Welcome back to StockFlow');
      navigate(from, { replace: true });
    } catch (error) {
      const parsed = parseApiError(error, 'Invalid email or password');
      setServerError(parsed.message);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 55%, #f0fdfa 100%)',
        py: 4,
      }}
    >
      <Container maxWidth="xs">
        <Paper elevation={2} sx={{ p: 4 }}>
          <Stack spacing={3}>
            <Stack spacing={1} alignItems="center" textAlign="center">
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Inventory2Outlined />
              </Box>
              <Typography variant="h5" fontWeight={700}>
                Sign in to StockFlow
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Manage warehouses, inventory, purchases, and sales in one workspace.
              </Typography>
            </Stack>

            <LoginForm onSubmit={handleLogin} serverError={serverError} />

            <Typography variant="body2" textAlign="center" color="text.secondary">
              New to StockFlow?{' '}
              <Link component={RouterLink} to="/register" underline="hover" fontWeight={600}>
                Create an organization
              </Link>
            </Typography>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
