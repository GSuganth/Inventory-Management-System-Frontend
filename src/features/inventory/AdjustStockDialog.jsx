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
} from '@mui/material';
import { inventoryService } from '../../services/inventoryService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';

const adjustSchema = z.object({
  warehouseId: z.string().min(1, 'Select a warehouse'),
  productId: z.string().min(1, 'Select a product'),
  movementType: z.enum(['ADJUSTMENT_IN', 'ADJUSTMENT_OUT']),
  quantity: z.coerce
    .number({ invalid_type_error: 'Enter a valid quantity' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1'),
  reorderLevel: z
    .string()
    .trim()
    .refine((val) => val === '' || (/^\d+$/.test(val) && Number(val) >= 0), {
      message: 'Reorder level must be 0 or greater',
    }),
  reason: z.string().trim().max(255, 'Reason must not exceed 255 characters'),
});

export function AdjustStockDialog({
  open,
  warehouses,
  products,
  initialSelection,
  onClose,
  onAdjusted,
}) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(adjustSchema),
    defaultValues: {
      warehouseId: '',
      productId: '',
      movementType: 'ADJUSTMENT_IN',
      quantity: 1,
      reorderLevel: '',
      reason: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        warehouseId: initialSelection?.warehouseId || warehouses[0]?.id || '',
        productId: initialSelection?.productId || products[0]?.id || '',
        movementType: 'ADJUSTMENT_IN',
        quantity: 1,
        reorderLevel: '',
        reason: '',
      });
      setServerError('');
    }
  }, [open, initialSelection, warehouses, products, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = {
        warehouseId: values.warehouseId,
        productId: values.productId,
        movementType: values.movementType,
        quantity: values.quantity,
        reorderLevel: values.reorderLevel === '' ? null : Number(values.reorderLevel),
        reason: values.reason || null,
      };
      const updated = await inventoryService.adjustStock(payload);
      toast.success(
        `Adjusted ${updated.productSku} in ${updated.warehouseCode} (On Hand: ${updated.quantityOnHand})`
      );
      onAdjusted?.(updated);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to adjust stock');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>Adjust Stock</DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Controller
              name="warehouseId"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Warehouse"
                  fullWidth
                  error={Boolean(errors.warehouseId)}
                  helperText={errors.warehouseId?.message}
                >
                  {warehouses.map((wh) => (
                    <MenuItem key={wh.id} value={wh.id}>
                      {wh.code} — {wh.name}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            <Controller
              name="productId"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Product"
                  fullWidth
                  error={Boolean(errors.productId)}
                  helperText={errors.productId?.message}
                >
                  {products.map((prod) => (
                    <MenuItem key={prod.id} value={prod.id}>
                      {prod.sku} — {prod.name}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Controller
                name="movementType"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Adjustment Type" fullWidth>
                    <MenuItem value="ADJUSTMENT_IN">Stock In (+ Add)</MenuItem>
                    <MenuItem value="ADJUSTMENT_OUT">Stock Out (- Deduct)</MenuItem>
                  </TextField>
                )}
              />

              <TextField
                label="Quantity"
                type="number"
                inputProps={{ min: '1', step: '1' }}
                fullWidth
                error={Boolean(errors.quantity)}
                helperText={errors.quantity?.message}
                {...register('quantity')}
              />
            </Stack>

            <TextField
              label="Override Reorder Level (optional)"
              type="number"
              inputProps={{ min: '0', step: '1' }}
              fullWidth
              error={Boolean(errors.reorderLevel)}
              helperText={
                errors.reorderLevel?.message ||
                'Leave blank to keep existing or product default reorder level'
              }
              {...register('reorderLevel')}
            />

            <TextField
              label="Reason / Reference Note"
              placeholder="Initial stock count, cycle count correction, damaged goods..."
              fullWidth
              error={Boolean(errors.reason)}
              helperText={errors.reason?.message}
              {...register('reason')}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Applying...' : 'Apply Adjustment'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
