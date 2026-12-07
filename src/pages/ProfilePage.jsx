import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Grid2,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { userService } from '../services/userService';
import { parseApiError } from '../utils/errorParser';

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(150, 'Full name must not exceed 150 characters'),
  phone: z.string().trim().max(30, 'Phone must not exceed 30 characters'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(100, 'New password must not exceed 100 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const toast = useToast();

  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors, isSubmitting: savingProfile, isDirty: profileDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      phone: user?.phone || '',
    },
  });

  useEffect(() => {
    if (user) {
      resetProfile({
        fullName: user.fullName || '',
        phone: user.phone || '',
      });
    }
  }, [user, resetProfile]);

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: savingPassword },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSaveProfile = async (values) => {
    setProfileError('');
    try {
      await userService.updateMyProfile({
        fullName: values.fullName,
        phone: values.phone || null,
      });
      await refreshProfile();
      toast.success('Profile updated');
    } catch (error) {
      setProfileError(parseApiError(error, 'Failed to update profile').message);
    }
  };

  const onChangePassword = async (values) => {
    setPasswordError('');
    try {
      await userService.changeMyPassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      resetPassword();
      toast.success('Password changed successfully');
    } catch (error) {
      setPasswordError(parseApiError(error, 'Failed to change password').message);
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          My Profile
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage your personal account information and security credentials.
        </Typography>
      </Box>

      <Grid2 container spacing={3}>
        <Grid2 size={{ xs: 12, md: 6 }}>
          <Paper elevation={0} variant="outlined" sx={{ p: 3 }}>
            <form onSubmit={handleProfileSubmit(onSaveProfile)} noValidate>
              <Stack spacing={2.5}>
                <Typography variant="h6" fontWeight={700}>
                  Personal Details
                </Typography>

                {profileError && <Alert severity="error">{profileError}</Alert>}

                <TextField label="Email Address" value={user?.email || ''} fullWidth disabled />

                <TextField
                  label="Full Name"
                  fullWidth
                  error={Boolean(profileErrors.fullName)}
                  helperText={profileErrors.fullName?.message}
                  {...registerProfile('fullName')}
                />

                <TextField
                  label="Phone Number"
                  fullWidth
                  error={Boolean(profileErrors.phone)}
                  helperText={profileErrors.phone?.message}
                  {...registerProfile('phone')}
                />

                <Stack direction="row" justifyContent="flex-end">
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={savingProfile || !profileDirty}
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </Button>
                </Stack>
              </Stack>
            </form>
          </Paper>
        </Grid2>

        <Grid2 size={{ xs: 12, md: 6 }}>
          <Paper elevation={0} variant="outlined" sx={{ p: 3 }}>
            <form onSubmit={handlePasswordSubmit(onChangePassword)} noValidate>
              <Stack spacing={2.5}>
                <Typography variant="h6" fontWeight={700}>
                  Change Password
                </Typography>

                {passwordError && <Alert severity="error">{passwordError}</Alert>}

                <TextField
                  label="Current Password"
                  type="password"
                  fullWidth
                  autoComplete="current-password"
                  error={Boolean(passwordErrors.currentPassword)}
                  helperText={passwordErrors.currentPassword?.message}
                  {...registerPassword('currentPassword')}
                />

                <TextField
                  label="New Password"
                  type="password"
                  fullWidth
                  autoComplete="new-password"
                  error={Boolean(passwordErrors.newPassword)}
                  helperText={passwordErrors.newPassword?.message}
                  {...registerPassword('newPassword')}
                />

                <TextField
                  label="Confirm New Password"
                  type="password"
                  fullWidth
                  autoComplete="new-password"
                  error={Boolean(passwordErrors.confirmPassword)}
                  helperText={passwordErrors.confirmPassword?.message}
                  {...registerPassword('confirmPassword')}
                />

                <Stack direction="row" justifyContent="flex-end">
                  <Button type="submit" variant="outlined" disabled={savingPassword}>
                    {savingPassword ? 'Updating...' : 'Update Password'}
                  </Button>
                </Stack>
              </Stack>
            </form>
          </Paper>
        </Grid2>
      </Grid2>
    </Stack>
  );
}
