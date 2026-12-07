import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Button,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { COMMON_TIMEZONES, CURRENCIES } from '../../utils/roles';

const orgSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters')
    .max(150, 'Organization name must not exceed 150 characters'),
  baseCurrency: z.string().length(3, 'Base currency must be a 3-letter ISO code'),
  timezone: z.string().trim().min(1, 'Timezone is required').max(64),
});

export function OrganizationSettingsForm({ organization, canEdit, onSave }) {
  const [serverError, setServerError] = useState('');

  const timezoneOptions =
    organization?.timezone && !COMMON_TIMEZONES.includes(organization.timezone)
      ? [organization.timezone, ...COMMON_TIMEZONES]
      : COMMON_TIMEZONES;

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(orgSettingsSchema),
    defaultValues: {
      name: organization?.name || '',
      baseCurrency: organization?.baseCurrency || 'USD',
      timezone: organization?.timezone || 'UTC',
    },
  });

  useEffect(() => {
    if (organization) {
      reset({
        name: organization.name || '',
        baseCurrency: organization.baseCurrency || 'USD',
        timezone: organization.timezone || 'UTC',
      });
    }
  }, [organization, reset]);

  const submitForm = async (values) => {
    setServerError('');
    try {
      await onSave(values);
    } catch (error) {
      setServerError(error?.message || 'Failed to save organization settings');
    }
  };

  return (
    <form onSubmit={handleSubmit(submitForm)} noValidate>
      <Stack spacing={2.5}>
        {serverError && <Alert severity="error">{serverError}</Alert>}

        {!canEdit && (
          <Alert severity="info">
            Only organization Owners and Administrators can modify workspace settings.
          </Alert>
        )}

        <TextField
          label="Organization Name"
          fullWidth
          disabled={!canEdit}
          error={Boolean(errors.name)}
          helperText={errors.name?.message}
          {...register('name')}
        />

        <TextField
          label="Workspace Slug"
          fullWidth
          disabled
          value={organization?.slug || ''}
          helperText="Unique URL-friendly identifier generated for this workspace"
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
              disabled={!canEdit}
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
              label="Default Timezone"
              fullWidth
              disabled={!canEdit}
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

        {canEdit && (
          <Stack direction="row" justifyContent="flex-end">
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting || !isDirty}
            >
              {isSubmitting ? 'Saving...' : 'Save Settings'}
            </Button>
          </Stack>
        )}
      </Stack>
    </form>
  );
}
