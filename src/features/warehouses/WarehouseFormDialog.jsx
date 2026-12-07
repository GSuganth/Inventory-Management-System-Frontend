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
import { warehouseService } from '../../services/warehouseService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';

const warehouseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Warehouse code must be at least 2 characters')
    .max(32, 'Warehouse code must not exceed 32 characters'),
  name: z
    .string()
    .trim()
    .min(2, 'Warehouse name must be at least 2 characters')
    .max(150, 'Warehouse name must not exceed 150 characters'),
  address: z.string().trim().max(2000, 'Address must not exceed 2000 characters'),
  isDefault: z.boolean(),
  active: z.boolean(),
});

export function WarehouseFormDialog({ open, warehouse, onClose, onSaved }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const isEdit = Boolean(warehouse);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(warehouseSchema),
    defaultValues: {
      code: '',
      name: '',
      address: '',
      isDefault: false,
      active: true,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        code: warehouse?.code || '',
        name: warehouse?.name || '',
        address: warehouse?.address || '',
        isDefault: Boolean(warehouse?.isDefault),
        active: warehouse ? Boolean(warehouse.active) : true,
      });
      setServerError('');
    }
  }, [open, warehouse, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      code: values.code.toUpperCase(),
      name: values.name,
      address: values.address || null,
      isDefault: values.isDefault,
      active: values.active,
    };

    try {
      const saved = isEdit
        ? await warehouseService.updateWarehouse(warehouse.id, payload)
        : await warehouseService.createWarehouse(payload);
      toast.success(
        isEdit
          ? `Updated warehouse "${saved.name}" (${saved.code})`
          : `Created warehouse "${saved.name}" (${saved.code})`
      );
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to save warehouse');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>
          {isEdit ? 'Edit Warehouse' : 'Create Warehouse'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Warehouse Code"
                placeholder="WH-MAIN"
                fullWidth
                required
                autoFocus
                error={Boolean(errors.code)}
                helperText={errors.code?.message}
                {...register('code')}
              />
              <TextField
                label="Warehouse Name"
                fullWidth
                required
                error={Boolean(errors.name)}
                helperText={errors.name?.message}
                {...register('name')}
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

            <Stack direction="row" spacing={3} flexWrap="wrap">
              <Controller
                name="isDefault"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={
                      <Switch
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                      />
                    }
                    label="Default warehouse"
                  />
                )}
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
                    label="Warehouse is active"
                  />
                )}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Warehouse'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
