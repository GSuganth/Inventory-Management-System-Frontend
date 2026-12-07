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
  MenuItem,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import { productService } from '../../services/productService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';

const UNITS = ['PCS', 'KG', 'G', 'LTR', 'ML', 'BOX', 'PACK', 'SET', 'MTR'];

const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Product name must be at least 2 characters')
    .max(200, 'Product name must not exceed 200 characters'),
  sku: z
    .string()
    .trim()
    .min(1, 'SKU is required')
    .max(64, 'SKU must not exceed 64 characters'),
  barcode: z.string().trim().max(64, 'Barcode must not exceed 64 characters'),
  categoryId: z.string(),
  unitOfMeasure: z
    .string()
    .trim()
    .min(1, 'Unit of measure is required')
    .max(20, 'Unit must not exceed 20 characters'),
  costPrice: z.coerce
    .number({ invalid_type_error: 'Enter a valid cost price' })
    .min(0, 'Cost price must be zero or greater'),
  sellingPrice: z.coerce
    .number({ invalid_type_error: 'Enter a valid selling price' })
    .min(0, 'Selling price must be zero or greater'),
  defaultReorderLevel: z.coerce
    .number({ invalid_type_error: 'Enter a valid reorder level' })
    .int('Reorder level must be a whole number')
    .min(0, 'Reorder level must be zero or greater'),
  description: z.string().trim().max(4000, 'Description must not exceed 4000 characters'),
  active: z.boolean(),
});

export function ProductFormDialog({ open, product, categoryOptions, currency, onClose, onSaved }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const isEdit = Boolean(product);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      sku: '',
      barcode: '',
      categoryId: '',
      unitOfMeasure: 'PCS',
      costPrice: 0,
      sellingPrice: 0,
      defaultReorderLevel: 10,
      description: '',
      active: true,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: product?.name || '',
        sku: product?.sku || '',
        barcode: product?.barcode || '',
        categoryId: product?.categoryId || '',
        unitOfMeasure: product?.unitOfMeasure || 'PCS',
        costPrice: product?.costPrice ?? 0,
        sellingPrice: product?.sellingPrice ?? 0,
        defaultReorderLevel: product?.defaultReorderLevel ?? 10,
        description: product?.description || '',
        active: product ? Boolean(product.active) : true,
      });
      setServerError('');
    }
  }, [open, product, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      categoryId: values.categoryId || null,
      sku: values.sku,
      barcode: values.barcode || null,
      name: values.name,
      description: values.description || null,
      unitOfMeasure: values.unitOfMeasure,
      costPrice: values.costPrice,
      sellingPrice: values.sellingPrice,
      defaultReorderLevel: values.defaultReorderLevel,
      active: values.active,
    };

    try {
      const saved = isEdit
        ? await productService.updateProduct(product.id, payload)
        : await productService.createProduct(payload);
      toast.success(
        isEdit
          ? `Updated product "${saved.name}" (${saved.sku})`
          : `Created product "${saved.name}" (${saved.sku})`
      );
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to save product');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>
          {isEdit ? 'Edit Product' : 'Create Product'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Product Name"
                fullWidth
                required
                autoFocus
                error={Boolean(errors.name)}
                helperText={errors.name?.message}
                {...register('name')}
              />
              <TextField
                label="SKU (Unique per Org)"
                fullWidth
                required
                error={Boolean(errors.sku)}
                helperText={errors.sku?.message}
                {...register('sku')}
              />
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Controller
                name="categoryId"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Category" fullWidth>
                    <MenuItem value="">Uncategorized</MenuItem>
                    {(categoryOptions || []).map((opt) => (
                      <MenuItem key={opt.id} value={opt.id}>
                        {opt.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />

              <TextField
                label="Barcode (optional)"
                fullWidth
                error={Boolean(errors.barcode)}
                helperText={errors.barcode?.message}
                {...register('barcode')}
              />

              <Controller
                name="unitOfMeasure"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="Unit"
                    fullWidth
                    error={Boolean(errors.unitOfMeasure)}
                    helperText={errors.unitOfMeasure?.message}
                  >
                    {UNITS.map((unit) => (
                      <MenuItem key={unit} value={unit}>
                        {unit}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label={`Cost Price (${currency || 'USD'})`}
                type="number"
                inputProps={{ step: '0.01', min: '0' }}
                fullWidth
                error={Boolean(errors.costPrice)}
                helperText={errors.costPrice?.message}
                {...register('costPrice')}
              />
              <TextField
                label={`Selling Price (${currency || 'USD'})`}
                type="number"
                inputProps={{ step: '0.01', min: '0' }}
                fullWidth
                error={Boolean(errors.sellingPrice)}
                helperText={errors.sellingPrice?.message}
                {...register('sellingPrice')}
              />
              <TextField
                label="Default Reorder Level"
                type="number"
                inputProps={{ step: '1', min: '0' }}
                fullWidth
                error={Boolean(errors.defaultReorderLevel)}
                helperText={errors.defaultReorderLevel?.message}
                {...register('defaultReorderLevel')}
              />
            </Stack>

            <TextField
              label="Description"
              fullWidth
              multiline
              rows={2}
              error={Boolean(errors.description)}
              helperText={errors.description?.message}
              {...register('description')}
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
                  label="Product is active"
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
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
