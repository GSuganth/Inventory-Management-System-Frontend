import { useEffect, useState } from 'react';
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
import { MEMBERSHIP_STATUS_OPTIONS, ROLE_OPTIONS, ROLES } from '../../utils/roles';

const editMemberSchema = z.object({
  role: z.enum(['OWNER', 'ADMIN', 'MANAGER', 'STAFF', 'VIEWER']),
  status: z.enum(['ACTIVE', 'INVITED', 'SUSPENDED']),
});

export function EditMemberDialog({ member, open, onClose, actorRole, onUpdated }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');

  const assignableRoles = ROLE_OPTIONS.filter(
    (option) => option.value !== ROLES.OWNER || actorRole === ROLES.OWNER
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(editMemberSchema),
    defaultValues: {
      role: member?.role || ROLES.STAFF,
      status: member?.status || 'ACTIVE',
    },
  });

  useEffect(() => {
    if (member) {
      reset({
        role: member.role,
        status: member.status,
      });
      setServerError('');
    }
  }, [member, reset]);

  const onSubmit = async (values) => {
    if (!member) return;
    setServerError('');
    try {
      const updated = await userService.updateMember(member.membershipId, values);
      toast.success(`Updated ${updated.fullName}'s membership`);
      onUpdated?.(updated);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to update member');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>Manage Member Access</DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Typography variant="body2" color="text.secondary">
              Updating access for <strong>{member?.fullName}</strong> ({member?.email})
            </Typography>

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label="Role" fullWidth>
                  {assignableRoles.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label} ({opt.value})
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label="Membership Status" fullWidth>
                  {MEMBERSHIP_STATUS_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
