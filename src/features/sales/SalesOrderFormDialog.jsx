import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Chip,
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
import { inventoryService } from '../../services/inventoryService';
import { salesService } from '../../services/salesService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';

const lineItemSchema = z.object({
  productId: z.string().min(1, 'Select a product'),
  quantityOrdered: z.coerce
    .number({ invalid_type_error: 'Enter quantity' })
    .int('Whole number required')
    .min(1, 'Min 1'),
  unitPrice: z.coerce
    .number({ invalid_type_error: 'Enter unit price' })
    .min(0, 'Min 0'),
});

const salesOrderSchema = z.object({
  soNumber: z.string().trim().max(40, 'SO number must not exceed 40 characters'),
  customerId: z.string().min(1, 'Select a customer'),
  warehouseId: z.string().min(1, 'Select a source warehouse'),
  orderDate: z.string().min(1, 'Order date is required'),
  taxAmount: z.coerce
    .number({ invalid_type_error: 'Enter valid tax' })
    .min(0, 'Tax cannot be negative'),
  notes: z.string().trim().max(4000, 'Notes must not exceed 4000 characters'),
  confirmOrder: z.boolean(),
  items: z
    .array(lineItemSchema)
    .min(1, 'Add at least one line item')
    .refine(
      (items) => {
        const ids = items.map((i) => i.productId).filter(Boolean);
        return new Set(ids).size === ids.length;
      },
      { message: 'Each product can only appear once per sales order' }
    ),
});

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

export function SalesOrderFormDialog({
  open,
  order,
  customers,
  warehouses,
  products,
  currency,
  onClose,
  onSaved,
}) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const [stockByProductId, setStockByProductId] = useState({});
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
    resolver: zodResolver(salesOrderSchema),
    defaultValues: {
      soNumber: '',
      customerId: '',
      warehouseId: '',
      orderDate: todayStr,
      taxAmount: 0,
      notes: '',
      confirmOrder: false,
      items: [{ productId: '', quantityOrdered: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const watchedWarehouseId = useWatch({ control, name: 'warehouseId' });
  const watchedItems = useWatch({ control, name: 'items' }) || [];
  const watchedTax = useWatch({ control, name: 'taxAmount' }) || 0;

  useEffect(() => {
    if (!open || !watchedWarehouseId) {
      setStockByProductId({});
      return;
    }
    let active = true;
    const fetchWarehouseStock = async () => {
      try {
        const data = await inventoryService.listInventory({
          warehouseId: watchedWarehouseId,
          page: 0,
          size: 200,
        });
        if (!active) return;
        const map = {};
        (data.content || []).forEach((inv) => {
          map[inv.productId] = inv.availableQuantity;
        });
        setStockByProductId(map);
      } catch {
        if (active) setStockByProductId({});
      }
    };
    fetchWarehouseStock();
    return () => {
      active = false;
    };
  }, [open, watchedWarehouseId]);

  const subtotal = watchedItems.reduce((sum, item) => {
    const qty = Number(item?.quantityOrdered || 0);
    const price = Number(item?.unitPrice || 0);
    return sum + (Number.isFinite(qty) && Number.isFinite(price) ? qty * price : 0);
  }, 0);
  const taxNumeric = Number.isFinite(Number(watchedTax)) ? Number(watchedTax) : 0;
  const totalAmount = subtotal + taxNumeric;

  useEffect(() => {
    if (open) {
      if (order) {
        reset({
          soNumber: order.soNumber || '',
          customerId: order.customerId || '',
          warehouseId: order.warehouseId || '',
          orderDate: order.orderDate || todayStr,
          taxAmount: order.taxAmount ?? 0,
          notes: order.notes || '',
          confirmOrder: false,
          items: (order.items || []).map((item) => ({
            productId: item.productId,
            quantityOrdered: item.quantityOrdered,
            unitPrice: item.unitPrice,
          })),
        });
      } else {
        reset({
          soNumber: '',
          customerId: customers[0]?.id || '',
          warehouseId: warehouses[0]?.id || '',
          orderDate: todayStr,
          taxAmount: 0,
          notes: '',
          confirmOrder: false,
          items: [
            {
              productId: products[0]?.id || '',
              quantityOrdered: 1,
              unitPrice: products[0]?.sellingPrice ?? 0,
            },
          ],
        });
      }
      setServerError('');
    }
  }, [open, order, customers, warehouses, products, todayStr, reset]);

  const handleProductChange = (index, productId, fieldOnChange) => {
    fieldOnChange(productId);
    const selected = products.find((p) => p.id === productId);
    if (selected) {
      setValue(`items.${index}.unitPrice`, selected.sellingPrice ?? 0, { shouldValidate: true });
    }
  };

  const onSubmit = async (values) => {
    setServerError('');
    const basePayload = {
      soNumber: values.soNumber || null,
      customerId: values.customerId,
      warehouseId: values.warehouseId,
      orderDate: values.orderDate,
      taxAmount: values.taxAmount,
      notes: values.notes || null,
      items: values.items.map((item) => ({
        productId: item.productId,
        quantityOrdered: item.quantityOrdered,
        unitPrice: item.unitPrice,
      })),
    };

    try {
      const saved = isEdit
        ? await salesService.updateSalesOrder(order.id, basePayload)
        : await salesService.createSalesOrder({
            ...basePayload,
            confirmOrder: values.confirmOrder,
          });
      toast.success(
        isEdit
          ? `Updated sales order ${saved.soNumber}`
          : `Created sales order ${saved.soNumber} (${saved.status})`
      );
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to save sales order');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>
          {isEdit ? `Edit Sales Order (${order?.soNumber})` : 'Create Sales Order'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="SO Number (optional)"
                placeholder="Auto-generated if blank"
                fullWidth
                error={Boolean(errors.soNumber)}
                helperText={errors.soNumber?.message}
                {...register('soNumber')}
              />

              <Controller
                name="customerId"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="Customer"
                    fullWidth
                    error={Boolean(errors.customerId)}
                    helperText={errors.customerId?.message}
                  >
                    {customers.map((cust) => (
                      <MenuItem key={cust.id} value={cust.id}>
                        {cust.name}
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
                    label="Fulfillment Warehouse"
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
                onClick={() => append({ productId: '', quantityOrdered: 1, unitPrice: 0 })}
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
                const selectedProductId = watchedItems[index]?.productId || '';
                const qty = Number(watchedItems[index]?.quantityOrdered || 0);
                const price = Number(watchedItems[index]?.unitPrice || 0);
                const lineTotal = Number.isFinite(qty * price) ? qty * price : 0;
                const available = selectedProductId ? (stockByProductId[selectedProductId] ?? 0) : null;
                const exceedsStock = available !== null && qty > available;

                return (
                  <Paper key={field.id} variant="outlined" sx={{ p: 1.5 }}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.5}
                      alignItems={{ sm: 'flex-start' }}
                    >
                      <Box sx={{ flex: 2, minWidth: 200 }}>
                        <Controller
                          name={`items.${index}.productId`}
                          control={control}
                          render={({ field: prodField }) => (
                            <TextField
                              {...prodField}
                              select
                              size="small"
                              label="Product"
                              fullWidth
                              onChange={(e) =>
                                handleProductChange(index, e.target.value, prodField.onChange)
                              }
                              error={Boolean(errors.items?.[index]?.productId)}
                              helperText={errors.items?.[index]?.productId?.message}
                            >
                              {products.map((prod) => (
                                <MenuItem key={prod.id} value={prod.id}>
                                  {prod.sku} — {prod.name} (Avail: {stockByProductId[prod.id] ?? 0})
                                </MenuItem>
                              ))}
                            </TextField>
                          )}
                        />
                        {available !== null && (
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.75 }}>
                            <Chip
                              size="small"
                              label={`Available in warehouse: ${available}`}
                              color={exceedsStock ? 'warning' : 'default'}
                              variant="outlined"
                            />
                          </Stack>
                        )}
                      </Box>

                      <TextField
                        size="small"
                        label="Qty"
                        type="number"
                        inputProps={{ min: '1', step: '1' }}
                        sx={{ width: { xs: '100%', sm: 100 } }}
                        error={Boolean(errors.items?.[index]?.quantityOrdered)}
                        helperText={
                          errors.items?.[index]?.quantityOrdered?.message ||
                          (exceedsStock ? 'Exceeds available' : '')
                        }
                        {...register(`items.${index}.quantityOrdered`)}
                      />

                      <TextField
                        size="small"
                        label="Unit Price"
                        type="number"
                        inputProps={{ min: '0', step: '0.01' }}
                        sx={{ width: { xs: '100%', sm: 130 } }}
                        error={Boolean(errors.items?.[index]?.unitPrice)}
                        helperText={errors.items?.[index]?.unitPrice?.message}
                        {...register(`items.${index}.unitPrice`)}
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
                  name="confirmOrder"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      control={
                        <Switch
                          checked={field.value}
                          onChange={(e) => field.onChange(e.target.checked)}
                        />
                      }
                      label="Confirm immediately as CONFIRMED"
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
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Sales Order'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
