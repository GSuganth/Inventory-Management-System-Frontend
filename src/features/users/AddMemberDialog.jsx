import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { userService } from '../../services/userService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';
import { ROLE_OPTIONS, ROLES } from '../../utils/roles';

const addMemberSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  fullName: z
    .string()
    .trim()
    .refine((val) => val.length === 0 || val.length >= 2, {
      message: 'Full name must be at least 2 characters',
    }),
  phone: z.string().trim().max(30, 'Phone must not exceed 30 characters'),
  password: z
    .string()
    .refine((val) => val.length === 0 || val.length >= 8, {
      message: 'Password must be at least 8 characters',
    }),
  role: z.enum(['OWNER', 'ADMIN', 'MANAGER', 'STAFF', 'VIEWER']),
});

export function AddMemberDialog({ open, onClose, actorRole, onAdded }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');

  const assignableRoles = ROLE_OPTIONS.filter(
    (option) => option.value !== ROLES.OWNER || actorRole === ROLES.OWNER
  );

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addMemberSchema),
    defaultValues: {
      email: '',
      fullName: '',
      phone: '',
      password: '',
      role: ROLES.STAFF,
    },
  });

  const handleClose = () => {
    setServerError('');
    reset();
    onClose();
  };

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = {
        email: values.email,
        fullName: values.fullName || null,
        phone: values.phone || null,
        password: values.password || null,
        role: values.role,
      };
      const created = await userService.addMember(payload);
      toast.success(`Added ${created.email} as ${created.role}`);
      reset();
      onAdded?.(created);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to add member');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>Add Team Member</DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Typography variant="body2" color="text.secondary">
              Enter an existing StockFlow email to add them directly, or provide a full name and temporary
              password to create a new user account.
            </Typography>

            <TextField
              label="Email Address"
              type="email"
              fullWidth
              required
              autoFocus
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
              {...register('email')}
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Full Name (for new users)"
                fullWidth
                error={Boolean(errors.fullName)}
                helperText={errors.fullName?.message}
                {...register('fullName')}
              />
              <TextField
                label="Phone (optional)"
                fullWidth
                error={Boolean(errors.phone)}
                helperText={errors.phone?.message}
                {...register('phone')}
              />
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Temporary Password (for new users)"
                type="password"
                fullWidth
                error={Boolean(errors.password)}
                helperText={errors.password?.message || 'Leave blank if the user already has an account'}
                {...register('password')}
              />

              <Controller
                name="role"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="Organization Role"
                    fullWidth
                    error={Boolean(errors.role)}
                    helperText={errors.role?.message}
                  >
                    {assignableRoles.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label} ({opt.value})
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleClose} color="inherit" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Adding...' : 'Add Member'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
