import { useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom';
import { Box, Container, Link, Paper, Stack, Typography } from '@mui/material';
import { Inventory2Outlined } from '@mui/icons-material';
import { RegisterForm } from '../features/auth/RegisterForm';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { parseApiError } from '../utils/errorParser';

export function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleRegister = async (payload) => {
    setServerError('');
    try {
      await register(payload);
      toast.success('Workspace created successfully');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to create account');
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
      <Container maxWidth="sm">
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
                Create your StockFlow workspace
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Set up your organization and owner account in seconds.
              </Typography>
            </Stack>

            <RegisterForm onSubmit={handleRegister} serverError={serverError} />

            <Typography variant="body2" textAlign="center" color="text.secondary">
              Already have an account?{' '}
              <Link component={RouterLink} to="/login" underline="hover" fontWeight={600}>
                Sign in
              </Link>
            </Typography>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
