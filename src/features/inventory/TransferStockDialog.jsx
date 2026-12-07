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

const transferSchema = z
  .object({
    sourceWarehouseId: z.string().min(1, 'Select source warehouse'),
    destinationWarehouseId: z.string().min(1, 'Select destination warehouse'),
    productId: z.string().min(1, 'Select a product'),
    quantity: z.coerce
      .number({ invalid_type_error: 'Enter a valid quantity' })
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1'),
    reason: z.string().trim().max(255, 'Reason must not exceed 255 characters'),
  })
  .refine((data) => data.sourceWarehouseId !== data.destinationWarehouseId, {
    message: 'Destination warehouse must differ from source warehouse',
    path: ['destinationWarehouseId'],
  });

export function TransferStockDialog({ open, warehouses, products, onClose, onTransferred }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      sourceWarehouseId: '',
      destinationWarehouseId: '',
      productId: '',
      quantity: 1,
      reason: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        sourceWarehouseId: warehouses[0]?.id || '',
        destinationWarehouseId: warehouses[1]?.id || '',
        productId: products[0]?.id || '',
        quantity: 1,
        reason: '',
      });
      setServerError('');
    }
  }, [open, warehouses, products, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const result = await inventoryService.transferStock({
        sourceWarehouseId: values.sourceWarehouseId,
        destinationWarehouseId: values.destinationWarehouseId,
        productId: values.productId,
        quantity: values.quantity,
        reason: values.reason || null,
      });
      toast.success(
        `Transferred ${values.quantity} ${result.sourceInventory.productSku} from ${result.sourceInventory.warehouseCode} to ${result.destinationInventory.warehouseCode}`
      );
      onTransferred?.(result);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to transfer stock');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>Transfer Stock Between Warehouses</DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Controller
                name="sourceWarehouseId"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="From Warehouse"
                    fullWidth
                    error={Boolean(errors.sourceWarehouseId)}
                    helperText={errors.sourceWarehouseId?.message}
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
                name="destinationWarehouseId"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="To Warehouse"
                    fullWidth
                    error={Boolean(errors.destinationWarehouseId)}
                    helperText={errors.destinationWarehouseId?.message}
                  >
                    {warehouses.map((wh) => (
                      <MenuItem key={wh.id} value={wh.id}>
                        {wh.code} — {wh.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Stack>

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

            <TextField
              label="Transfer Quantity"
              type="number"
              inputProps={{ min: '1', step: '1' }}
              fullWidth
              error={Boolean(errors.quantity)}
              helperText={errors.quantity?.message}
              {...register('quantity')}
            />

            <TextField
              label="Reason / Transfer Note"
              placeholder="Rebalancing stock across regional warehouses..."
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
            {isSubmitting ? 'Transferring...' : 'Transfer Stock'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
