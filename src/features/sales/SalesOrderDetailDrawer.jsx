import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import CancelOutlined from '@mui/icons-material/CancelOutlined';
import CheckCircleOutline from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/Close';
import EditOutlined from '@mui/icons-material/EditOutlined';
import LocalShippingOutlined from '@mui/icons-material/LocalShippingOutlined';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { inventoryService } from '../../services/inventoryService';
import { salesService } from '../../services/salesService';
import { parseApiError } from '../../utils/errorParser';
import { hasAnyRole, ROLES } from '../../utils/roles';
import { SO_STATUS_COLORS } from './salesConstants';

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

export function SalesOrderDetailDrawer({
  orderId,
  open,
  currency,
  onClose,
  onEditDraft,
  onOrderChanged,
}) {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const role = activeOrganization?.role;
  const canManage = hasAnyRole(role, [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER]);
  const canFulfill = hasAnyRole(role, [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]);

  const [order, setOrder] = useState(null);
  const [stockByProductId, setStockByProductId] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [fulfillQuantities, setFulfillQuantities] = useState({});
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    if (!open || !orderId) return;
    let active = true;

    const loadOrderAndStock = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await salesService.getSalesOrder(orderId);
        if (!active) return;
        setOrder(data);
        const initialQtys = {};
        (data.items || []).forEach((item) => {
          initialQtys[item.id] = item.remainingQuantity;
        });
        setFulfillQuantities(initialQtys);

        if (data.warehouseId) {
          const invData = await inventoryService.listInventory({
            warehouseId: data.warehouseId,
            page: 0,
            size: 200,
          });
          if (active) {
            const map = {};
            (invData.content || []).forEach((inv) => {
              map[inv.productId] = inv.availableQuantity;
            });
            setStockByProductId(map);
          }
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load sales order details').message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadOrderAndStock();
    return () => {
      active = false;
    };
  }, [open, orderId]);

  const syncUpdatedOrder = async (updated) => {
    setOrder(updated);
    const nextQtys = {};
    (updated.items || []).forEach((item) => {
      nextQtys[item.id] = item.remainingQuantity;
    });
    setFulfillQuantities(nextQtys);
    if (updated.warehouseId) {
      try {
        const invData = await inventoryService.listInventory({
          warehouseId: updated.warehouseId,
          page: 0,
          size: 200,
        });
        const map = {};
        (invData.content || []).forEach((inv) => {
          map[inv.productId] = inv.availableQuantity;
        });
        setStockByProductId(map);
      } catch {
        // Ignore secondary stock refresh failure
      }
    }
    onOrderChanged?.(updated);
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction || !order) return;
    setSubmittingAction(true);
    try {
      if (confirmAction === 'CONFIRM') {
        const updated = await salesService.confirmSalesOrder(order.id);
        toast.success(`Sales order ${updated.soNumber} confirmed`);
        await syncUpdatedOrder(updated);
      } else if (confirmAction === 'CANCEL') {
        const updated = await salesService.cancelSalesOrder(order.id);
        toast.info(`Sales order ${updated.soNumber} cancelled`);
        await syncUpdatedOrder(updated);
      } else if (confirmAction === 'FULFILL_ALL') {
        const updated = await salesService.fulfillSalesOrder(order.id, null);
        toast.success(`Fulfilled all remaining items for ${updated.soNumber}`);
        await syncUpdatedOrder(updated);
      } else if (confirmAction === 'FULFILL_PARTIAL') {
        const itemsToFulfill = (order.items || [])
          .filter((item) => item.remainingQuantity > 0)
          .map((item) => ({
            itemId: item.id,
            quantityToFulfill: Number(fulfillQuantities[item.id] || 0),
          }))
          .filter((entry) => entry.quantityToFulfill > 0);

        if (itemsToFulfill.length === 0) {
          toast.warning('Enter at least one quantity greater than 0 to fulfill');
          setConfirmAction(null);
          setSubmittingAction(false);
          return;
        }
        const updated = await salesService.fulfillSalesOrder(order.id, {
          items: itemsToFulfill,
        });
        toast.success(`Recorded fulfillment for ${updated.soNumber} (${updated.status})`);
        await syncUpdatedOrder(updated);
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to update sales order').message);
    } finally {
      setSubmittingAction(false);
    }
  };

  const isDraft = order?.status === 'DRAFT';
  const canFulfillOrder =
    canFulfill && (order?.status === 'CONFIRMED' || order?.status === 'PARTIALLY_FULFILLED');
  const canCancelOrder =
    canManage && (order?.status === 'DRAFT' || order?.status === 'CONFIRMED');

  return (
    <>
      <Drawer
        anchor="right"
        open={open}
        onClose={onClose}
        PaperProps={{ sx: { width: { xs: '100%', sm: 640, md: 720 } } }}
      >
        <Box sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Box>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Typography variant="h6" fontWeight={700} fontFamily="monospace">
                  {order?.soNumber || 'Sales Order'}
                </Typography>
                {order?.status && (
                  <Chip
                    label={order.status.replace('_', ' ')}
                    size="small"
                    color={SO_STATUS_COLORS[order.status] || 'default'}
                  />
                )}
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Created by {order?.createdByName || '—'}
              </Typography>
            </Box>
            <IconButton onClick={onClose} aria-label="close drawer">
              <CloseIcon />
            </IconButton>
          </Stack>

          <Divider sx={{ mb: 2.5 }} />

          {loading ? (
            <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Alert severity="error">{error}</Alert>
          ) : order ? (
            <Stack spacing={2.5} sx={{ flexGrow: 1, overflowY: 'auto' }}>
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between">
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Customer
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {order.customerName}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Fulfillment Warehouse
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {order.warehouseCode} — {order.warehouseName}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Order Date
                    </Typography>
                    <Typography variant="body2">{order.orderDate}</Typography>
                  </Box>
                </Stack>
                {order.notes && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                    Notes: {order.notes}
                  </Typography>
                )}
              </Paper>

              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Product</TableCell>
                      <TableCell align="right">Available</TableCell>
                      <TableCell align="right">Fulfilled</TableCell>
                      {canFulfillOrder && <TableCell align="right">Fulfill Now</TableCell>}
                      <TableCell align="right">Unit Price</TableCell>
                      <TableCell align="right">Line Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(order.items || []).map((item) => {
                      const available = stockByProductId[item.productId] ?? 0;
                      const shortage = item.remainingQuantity > available;
                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {item.productName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                              {item.productSku} · {item.unitOfMeasure}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Chip
                              size="small"
                              label={available}
                              color={shortage && item.remainingQuantity > 0 ? 'warning' : 'default'}
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="right">
                            {item.quantityFulfilled} / {item.quantityOrdered}
                          </TableCell>
                          {canFulfillOrder && (
                            <TableCell align="right" sx={{ width: 110 }}>
                              {item.remainingQuantity > 0 ? (
                                <TextField
                                  size="small"
                                  type="number"
                                  inputProps={{
                                    min: 0,
                                    max: item.remainingQuantity,
                                    step: 1,
                                  }}
                                  value={fulfillQuantities[item.id] ?? 0}
                                  onChange={(e) =>
                                    setFulfillQuantities((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                />
                              ) : (
                                <Chip label="Done" size="small" color="success" variant="outlined" />
                              )}
                            </TableCell>
                          )}
                          <TableCell align="right">{formatMoney(item.unitPrice, currency)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 600 }}>
                            {formatMoney(item.lineTotal, currency)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              <Paper variant="outlined" sx={{ p: 2, alignSelf: 'flex-end', minWidth: 260 }}>
                <Stack spacing={0.5}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Subtotal
                    </Typography>
                    <Typography variant="body2">{formatMoney(order.subtotal, currency)}</Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Tax
                    </Typography>
                    <Typography variant="body2">{formatMoney(order.taxAmount, currency)}</Typography>
                  </Stack>
                  <Divider sx={{ my: 0.5 }} />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="subtitle2" fontWeight={700}>
                      Total
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                      {formatMoney(order.totalAmount, currency)}
                    </Typography>
                  </Stack>
                </Stack>
              </Paper>

              <Divider />

              <Stack direction="row" spacing={1.5} flexWrap="wrap" justifyContent="flex-end" gap={1}>
                {canManage && isDraft && (
                  <>
                    <Button
                      variant="outlined"
                      startIcon={<EditOutlined />}
                      onClick={() => {
                        onClose();
                        onEditDraft?.(order);
                      }}
                    >
                      Edit Draft
                    </Button>
                    <Button
                      variant="contained"
                      startIcon={<CheckCircleOutline />}
                      onClick={() => setConfirmAction('CONFIRM')}
                    >
                      Confirm Order
                    </Button>
                  </>
                )}

                {canFulfillOrder && (
                  <>
                    <Button
                      variant="outlined"
                      startIcon={<LocalShippingOutlined />}
                      onClick={() => setConfirmAction('FULFILL_PARTIAL')}
                    >
                      Fulfill Entered Qty
                    </Button>
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={<LocalShippingOutlined />}
                      onClick={() => setConfirmAction('FULFILL_ALL')}
                    >
                      Fulfill All Remaining
                    </Button>
                  </>
                )}

                {canCancelOrder && (
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<CancelOutlined />}
                    onClick={() => setConfirmAction('CANCEL')}
                  >
                    Cancel Order
                  </Button>
                )}
              </Stack>
            </Stack>
          ) : null}
        </Box>
      </Drawer>

      <Dialog open={Boolean(confirmAction)} onClose={() => setConfirmAction(null)}>
        <DialogTitle fontWeight={700}>Confirm Sales Order Action</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {confirmAction === 'CONFIRM' &&
              `Confirm sales order ${order?.soNumber}? Line items will be locked from further edits.`}
            {confirmAction === 'CANCEL' &&
              `Cancel sales order ${order?.soNumber}? Cancelled orders cannot be confirmed or fulfilled.`}
            {confirmAction === 'FULFILL_ALL' &&
              `Fulfill all remaining items for ${order?.soNumber} from ${order?.warehouseCode}? This will decrement warehouse inventory and record SALES_SHIPMENT stock movements.`}
            {confirmAction === 'FULFILL_PARTIAL' &&
              `Fulfill the entered quantities for ${order?.soNumber} from ${order?.warehouseCode}? Inventory and stock movement history will update immediately.`}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmAction(null)} color="inherit" disabled={submittingAction}>
            Cancel
          </Button>
          <Button
            onClick={executeConfirmedAction}
            variant="contained"
            color={confirmAction === 'CANCEL' ? 'error' : 'primary'}
            disabled={submittingAction}
          >
            {submittingAction ? 'Processing...' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
