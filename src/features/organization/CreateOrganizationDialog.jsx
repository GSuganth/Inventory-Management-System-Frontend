import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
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
} from '@mui/material';
import { organizationService } from '../../services/organizationService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';
import { COMMON_TIMEZONES, CURRENCIES } from '../../utils/roles';

const createOrgSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters')
    .max(150, 'Organization name must not exceed 150 characters'),
  baseCurrency: z.string().length(3, 'Select a 3-letter currency code'),
  timezone: z.string().trim().min(1, 'Timezone is required').max(64),
});

export function CreateOrganizationDialog({ open, onClose, onCreated }) {
  const { switchOrganization } = useAuth();
  const toast = useToast();
  const [serverError, setServerError] = useState('');

  const defaultTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const timezoneOptions = COMMON_TIMEZONES.includes(defaultTimezone)
    ? COMMON_TIMEZONES
    : [defaultTimezone, ...COMMON_TIMEZONES];

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createOrgSchema),
    defaultValues: {
      name: '',
      baseCurrency: 'USD',
      timezone: defaultTimezone,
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
      const created = await organizationService.createOrganization(values);
      await switchOrganization(created.id);
      toast.success(`Switched to new workspace "${created.name}"`);
      reset();
      onCreated?.(created);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to create organization');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>Create New Organization</DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <TextField
              label="Organization Name"
              fullWidth
              autoFocus
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
              {...register('name')}
            />

            <Controller
              name="baseCurrency"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Base Currency"
                  fullWidth
                  error={Boolean(errors.baseCurrency)}
                  helperText={errors.baseCurrency?.message}
                >
                  {CURRENCIES.map((code) => (
                    <MenuItem key={code} value={code}>
                      {code}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            <Controller
              name="timezone"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Timezone"
                  fullWidth
                  error={Boolean(errors.timezone)}
                  helperText={errors.timezone?.message}
                >
                  {timezoneOptions.map((tz) => (
                    <MenuItem key={tz} value={tz}>
                      {tz}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleClose} color="inherit" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create & Switch'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
