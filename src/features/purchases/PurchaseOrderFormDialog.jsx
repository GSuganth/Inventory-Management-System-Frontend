import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import AddOutlined from '@mui/icons-material/AddOutlined';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import { purchaseService } from '../../services/purchaseService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';

const lineItemSchema = z.object({
  productId: z.string().min(1, 'Select a product'),
  quantityOrdered: z.coerce
    .number({ invalid_type_error: 'Enter quantity' })
    .int('Whole number required')
    .min(1, 'Min 1'),
  unitCost: z.coerce
    .number({ invalid_type_error: 'Enter unit cost' })
    .min(0, 'Min 0'),
});

const purchaseOrderSchema = z
  .object({
    poNumber: z.string().trim().max(40, 'PO number must not exceed 40 characters'),
    supplierId: z.string().min(1, 'Select a supplier'),
    warehouseId: z.string().min(1, 'Select a destination warehouse'),
    orderDate: z.string().min(1, 'Order date is required'),
    expectedDate: z.string(),
    taxAmount: z.coerce
      .number({ invalid_type_error: 'Enter valid tax' })
      .min(0, 'Tax cannot be negative'),
    notes: z.string().trim().max(4000, 'Notes must not exceed 4000 characters'),
    submitOrder: z.boolean(),
    items: z
      .array(lineItemSchema)
      .min(1, 'Add at least one line item')
      .refine(
        (items) => {
          const ids = items.map((i) => i.productId).filter(Boolean);
          return new Set(ids).size === ids.length;
        },
        { message: 'Each product can only appear once per purchase order' }
      ),
  })
  .refine(
    (data) => !data.expectedDate || !data.orderDate || data.expectedDate >= data.orderDate,
    {
      message: 'Expected date cannot be earlier than order date',
      path: ['expectedDate'],
    }
  );

function formatMoney(amount, currency) {
  const numeric = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD',
    }).format(numeric);
  } catch {
    return `${currency || 'USD'} ${numeric.toFixed(2)}`;
  }
}

export function PurchaseOrderFormDialog({
  open,
  order,
  suppliers,
  warehouses,
  products,
  currency,
  onClose,
  onSaved,
}) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const isEdit = Boolean(order);

  const todayStr = new Date().toISOString().slice(0, 10);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues: {
      poNumber: '',
      supplierId: '',
      warehouseId: '',
      orderDate: todayStr,
      expectedDate: '',
      taxAmount: 0,
      notes: '',
      submitOrder: false,
      items: [{ productId: '', quantityOrdered: 1, unitCost: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const watchedItems = useWatch({ control, name: 'items' }) || [];
  const watchedTax = useWatch({ control, name: 'taxAmount' }) || 0;

  const subtotal = watchedItems.reduce((sum, item) => {
    const qty = Number(item?.quantityOrdered || 0);
    const cost = Number(item?.unitCost || 0);
    return sum + (Number.isFinite(qty) && Number.isFinite(cost) ? qty * cost : 0);
  }, 0);
  const taxNumeric = Number.isFinite(Number(watchedTax)) ? Number(watchedTax) : 0;
  const totalAmount = subtotal + taxNumeric;

  useEffect(() => {
    if (open) {
      if (order) {
        reset({
          poNumber: order.poNumber || '',
          supplierId: order.supplierId || '',
          warehouseId: order.warehouseId || '',
          orderDate: order.orderDate || todayStr,
          expectedDate: order.expectedDate || '',
          taxAmount: order.taxAmount ?? 0,
          notes: order.notes || '',
          submitOrder: false,
          items: (order.items || []).map((item) => ({
            productId: item.productId,
            quantityOrdered: item.quantityOrdered,
            unitCost: item.unitCost,
          })),
        });
      } else {
        reset({
          poNumber: '',
          supplierId: suppliers[0]?.id || '',
          warehouseId: warehouses[0]?.id || '',
          orderDate: todayStr,
          expectedDate: '',
          taxAmount: 0,
          notes: '',
          submitOrder: false,
          items: [{ productId: products[0]?.id || '', quantityOrdered: 1, unitCost: products[0]?.costPrice ?? 0 }],
        });
      }
      setServerError('');
    }
  }, [open, order, suppliers, warehouses, products, todayStr, reset]);

  const handleProductChange = (index, productId, fieldOnChange) => {
    fieldOnChange(productId);
    const selected = products.find((p) => p.id === productId);
    if (selected) {
      setValue(`items.${index}.unitCost`, selected.costPrice ?? 0, { shouldValidate: true });
    }
  };

  const onSubmit = async (values) => {
    setServerError('');
    const basePayload = {
      poNumber: values.poNumber || null,
      supplierId: values.supplierId,
      warehouseId: values.warehouseId,
      orderDate: values.orderDate,
      expectedDate: values.expectedDate || null,
      taxAmount: values.taxAmount,
      notes: values.notes || null,
      items: values.items.map((item) => ({
        productId: item.productId,
        quantityOrdered: item.quantityOrdered,
        unitCost: item.unitCost,
      })),
    };

    try {
      const saved = isEdit
        ? await purchaseService.updatePurchaseOrder(order.id, basePayload)
        : await purchaseService.createPurchaseOrder({
            ...basePayload,
            submitOrder: values.submitOrder,
          });
      toast.success(
        isEdit
          ? `Updated purchase order ${saved.poNumber}`
          : `Created purchase order ${saved.poNumber} (${saved.status})`
      );
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to save purchase order');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>
          {isEdit ? `Edit Purchase Order (${order?.poNumber})` : 'Create Purchase Order'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="PO Number (optional)"
                placeholder="Auto-generated if blank"
                fullWidth
                error={Boolean(errors.poNumber)}
                helperText={errors.poNumber?.message}
                {...register('poNumber')}
              />

              <Controller
                name="supplierId"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="Supplier"
                    fullWidth
                    error={Boolean(errors.supplierId)}
                    helperText={errors.supplierId?.message}
                  >
                    {suppliers.map((sup) => (
                      <MenuItem key={sup.id} value={sup.id}>
                        {sup.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />

              <Controller
                name="warehouseId"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="Receiving Warehouse"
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
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Order Date"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                error={Boolean(errors.orderDate)}
                helperText={errors.orderDate?.message}
                {...register('orderDate')}
              />
              <TextField
                label="Expected Delivery Date"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                error={Boolean(errors.expectedDate)}
                helperText={errors.expectedDate?.message}
                {...register('expectedDate')}
              />
              <TextField
                label={`Tax Amount (${currency || 'USD'})`}
                type="number"
                inputProps={{ min: '0', step: '0.01' }}
                fullWidth
                error={Boolean(errors.taxAmount)}
                helperText={errors.taxAmount?.message}
                {...register('taxAmount')}
              />
            </Stack>

            <Divider />

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle1" fontWeight={700}>
                Order Line Items
              </Typography>
              <Button
                size="small"
                variant="outlined"
                startIcon={<AddOutlined />}
                onClick={() => append({ productId: '', quantityOrdered: 1, unitCost: 0 })}
              >
                Add Line
              </Button>
            </Stack>

            {errors.items?.root?.message && (
              <Alert severity="error">{errors.items.root.message}</Alert>
            )}
            {typeof errors.items?.message === 'string' && (
              <Alert severity="error">{errors.items.message}</Alert>
            )}

            <Stack spacing={1.5}>
              {fields.map((field, index) => {
                const qty = Number(watchedItems[index]?.quantityOrdered || 0);
                const cost = Number(watchedItems[index]?.unitCost || 0);
                const lineTotal = Number.isFinite(qty * cost) ? qty * cost : 0;

                return (
                  <Paper key={field.id} variant="outlined" sx={{ p: 1.5 }}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.5}
                      alignItems={{ sm: 'flex-start' }}
                    >
                      <Controller
                        name={`items.${index}.productId`}
                        control={control}
                        render={({ field: prodField }) => (
                          <TextField
                            {...prodField}
                            select
                            size="small"
                            label="Product"
                            sx={{ flex: 2, minWidth: 200 }}
                            onChange={(e) =>
                              handleProductChange(index, e.target.value, prodField.onChange)
                            }
                            error={Boolean(errors.items?.[index]?.productId)}
                            helperText={errors.items?.[index]?.productId?.message}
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
                        size="small"
                        label="Qty"
                        type="number"
                        inputProps={{ min: '1', step: '1' }}
                        sx={{ width: { xs: '100%', sm: 100 } }}
                        error={Boolean(errors.items?.[index]?.quantityOrdered)}
                        helperText={errors.items?.[index]?.quantityOrdered?.message}
                        {...register(`items.${index}.quantityOrdered`)}
                      />

                      <TextField
                        size="small"
                        label="Unit Cost"
                        type="number"
                        inputProps={{ min: '0', step: '0.01' }}
                        sx={{ width: { xs: '100%', sm: 130 } }}
                        error={Boolean(errors.items?.[index]?.unitCost)}
                        helperText={errors.items?.[index]?.unitCost?.message}
                        {...register(`items.${index}.unitCost`)}
                      />

                      <Box sx={{ minWidth: 110, pt: { sm: 1 }, textAlign: { sm: 'right' } }}>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Line Total
                        </Typography>
                        <Typography variant="body2" fontWeight={700}>
                          {formatMoney(lineTotal, currency)}
                        </Typography>
                      </Box>

                      <IconButton
                        color="error"
                        size="small"
                        disabled={fields.length <= 1}
                        onClick={() => remove(index)}
                        sx={{ mt: { sm: 0.5 } }}
                        aria-label="remove line item"
                      >
                        <DeleteOutline fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>

            <TextField
              label="Notes (optional)"
              fullWidth
              multiline
              rows={2}
              error={Boolean(errors.notes)}
              helperText={errors.notes?.message}
              {...register('notes')}
            />

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems={{ sm: 'center' }}
              gap={2}
            >
              {!isEdit ? (
                <Controller
                  name="submitOrder"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      control={
                        <Switch
                          checked={field.value}
                          onChange={(e) => field.onChange(e.target.checked)}
                        />
                      }
                      label="Submit immediately as ORDERED"
                    />
                  )}
                />
              ) : (
                <Box />
              )}

              <Paper variant="outlined" sx={{ px: 2.5, py: 1.5, minWidth: 240 }}>
                <Stack spacing={0.5}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Subtotal
                    </Typography>
                    <Typography variant="body2">{formatMoney(subtotal, currency)}</Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Tax
                    </Typography>
                    <Typography variant="body2">{formatMoney(taxNumeric, currency)}</Typography>
                  </Stack>
                  <Divider sx={{ my: 0.5 }} />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="subtitle2" fontWeight={700}>
                      Total
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                      {formatMoney(totalAmount, currency)}
                    </Typography>
                  </Stack>
                </Stack>
              </Paper>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Purchase Order'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
