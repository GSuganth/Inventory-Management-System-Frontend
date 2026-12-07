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
  FormControlLabel,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import { customerService } from '../../services/customerService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';

const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Customer name must be at least 2 characters')
    .max(180, 'Customer name must not exceed 180 characters'),
  email: z
    .string()
    .trim()
    .max(255, 'Email must not exceed 255 characters')
    .refine((val) => val.length === 0 || z.string().email().safeParse(val).success, {
      message: 'Enter a valid email address',
    }),
  phone: z.string().trim().max(30, 'Phone must not exceed 30 characters'),
  billingAddress: z.string().trim().max(2000, 'Billing address must not exceed 2000 characters'),
  shippingAddress: z.string().trim().max(2000, 'Shipping address must not exceed 2000 characters'),
  active: z.boolean(),
});

export function CustomerFormDialog({ open, customer, onClose, onSaved }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const isEdit = Boolean(customer);

  const {
    control,
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      billingAddress: '',
      shippingAddress: '',
      active: true,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: customer?.name || '',
        email: customer?.email || '',
        phone: customer?.phone || '',
        billingAddress: customer?.billingAddress || '',
        shippingAddress: customer?.shippingAddress || '',
        active: customer ? Boolean(customer.active) : true,
      });
      setServerError('');
    }
  }, [open, customer, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      name: values.name,
      email: values.email || null,
      phone: values.phone || null,
      billingAddress: values.billingAddress || null,
      shippingAddress: values.shippingAddress || null,
      active: values.active,
    };

    try {
      const saved = isEdit
        ? await customerService.updateCustomer(customer.id, payload)
        : await customerService.createCustomer(payload);
      toast.success(isEdit ? `Updated customer "${saved.name}"` : `Created customer "${saved.name}"`);
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to save customer');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>
          {isEdit ? 'Edit Customer' : 'Create Customer'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <TextField
              label="Customer Name"
              fullWidth
              required
              autoFocus
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
              {...register('name')}
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Email Address"
                type="email"
                fullWidth
                error={Boolean(errors.email)}
                helperText={errors.email?.message}
                {...register('email')}
              />
              <TextField
                label="Phone Number"
                fullWidth
                error={Boolean(errors.phone)}
                helperText={errors.phone?.message}
                {...register('phone')}
              />
            </Stack>

            <TextField
              label="Billing Address"
              fullWidth
              multiline
              rows={2}
              error={Boolean(errors.billingAddress)}
              helperText={errors.billingAddress?.message}
              {...register('billingAddress')}
            />

            <Stack direction="row" justifyContent="flex-end">
              <Button
                size="small"
                type="button"
                onClick={() =>
                  setValue('shippingAddress', getValues('billingAddress'), { shouldDirty: true })
                }
              >
                Copy Billing to Shipping
              </Button>
            </Stack>

            <TextField
              label="Shipping Address"
              fullWidth
              multiline
              rows={2}
              error={Boolean(errors.shippingAddress)}
              helperText={errors.shippingAddress?.message}
              {...register('shippingAddress')}
            />

            <Controller
              name="active"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Switch
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                  }
                  label="Customer is active"
                />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Customer'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
