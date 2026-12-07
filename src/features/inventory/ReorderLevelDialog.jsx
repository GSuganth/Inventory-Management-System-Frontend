import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { inventoryService } from '../../services/inventoryService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';

const reorderSchema = z.object({
  reorderLevel: z.coerce
    .number({ invalid_type_error: 'Enter a valid reorder level' })
    .int('Reorder level must be a whole number')
    .min(0, 'Reorder level must be zero or greater'),
});

export function ReorderLevelDialog({ item, open, onClose, onUpdated }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(reorderSchema),
    defaultValues: {
      reorderLevel: item?.reorderLevel ?? 0,
    },
  });

  useEffect(() => {
    if (item && open) {
      reset({ reorderLevel: item.reorderLevel ?? 0 });
      setServerError('');
    }
  }, [item, open, reset]);

  const onSubmit = async (values) => {
    if (!item) return;
    setServerError('');
    try {
      const updated = await inventoryService.updateReorderLevel(item.id, values.reorderLevel);
      toast.success(`Updated reorder level for ${updated.productSku} in ${updated.warehouseCode}`);
      onUpdated?.(updated);
      onClose();
    } catch (error) {
      setServerError(parseApiError(error, 'Failed to update reorder level').message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>Update Reorder Level</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Typography variant="body2" color="text.secondary">
              {item?.productName} ({item?.productSku}) in <strong>{item?.warehouseCode}</strong>
            </Typography>

            <TextField
              label="Reorder Level"
              type="number"
              inputProps={{ min: '0', step: '1' }}
              fullWidth
              autoFocus
              error={Boolean(errors.reorderLevel)}
              helperText={errors.reorderLevel?.message}
              {...register('reorderLevel')}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
