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
import { supplierService } from '../../services/supplierService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';

const supplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Supplier name must be at least 2 characters')
    .max(180, 'Supplier name must not exceed 180 characters'),
  contactName: z.string().trim().max(120, 'Contact name must not exceed 120 characters'),
  email: z
    .string()
    .trim()
    .max(255, 'Email must not exceed 255 characters')
    .refine((val) => val.length === 0 || z.string().email().safeParse(val).success, {
      message: 'Enter a valid email address',
    }),
  phone: z.string().trim().max(30, 'Phone must not exceed 30 characters'),
  taxId: z.string().trim().max(64, 'Tax ID must not exceed 64 characters'),
  address: z.string().trim().max(2000, 'Address must not exceed 2000 characters'),
  active: z.boolean(),
});

export function SupplierFormDialog({ open, supplier, onClose, onSaved }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const isEdit = Boolean(supplier);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: '',
      contactName: '',
      email: '',
      phone: '',
      taxId: '',
      address: '',
      active: true,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: supplier?.name || '',
        contactName: supplier?.contactName || '',
        email: supplier?.email || '',
        phone: supplier?.phone || '',
        taxId: supplier?.taxId || '',
        address: supplier?.address || '',
        active: supplier ? Boolean(supplier.active) : true,
      });
      setServerError('');
    }
  }, [open, supplier, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      name: values.name,
      contactName: values.contactName || null,
      email: values.email || null,
      phone: values.phone || null,
      taxId: values.taxId || null,
      address: values.address || null,
      active: values.active,
    };

    try {
      const saved = isEdit
        ? await supplierService.updateSupplier(supplier.id, payload)
        : await supplierService.createSupplier(payload);
      toast.success(isEdit ? `Updated supplier "${saved.name}"` : `Created supplier "${saved.name}"`);
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to save supplier');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>
          {isEdit ? 'Edit Supplier' : 'Create Supplier'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <TextField
              label="Supplier Name"
              fullWidth
              required
              autoFocus
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
              {...register('name')}
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Primary Contact Name"
                fullWidth
                error={Boolean(errors.contactName)}
                helperText={errors.contactName?.message}
                {...register('contactName')}
              />
              <TextField
                label="Tax ID / GST"
                fullWidth
                error={Boolean(errors.taxId)}
                helperText={errors.taxId?.message}
                {...register('taxId')}
              />
            </Stack>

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
              label="Address"
              fullWidth
              multiline
              rows={2}
              error={Boolean(errors.address)}
              helperText={errors.address?.message}
              {...register('address')}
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
                  label="Supplier is active"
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
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Supplier'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
