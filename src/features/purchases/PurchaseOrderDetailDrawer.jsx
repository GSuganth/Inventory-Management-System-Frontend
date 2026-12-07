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
import { purchaseService } from '../../services/purchaseService';
import { parseApiError } from '../../utils/errorParser';
import { hasAnyRole, ROLES } from '../../utils/roles';
import { PO_STATUS_COLORS } from './purchaseConstants';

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

export function PurchaseOrderDetailDrawer({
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
  const canReceive = hasAnyRole(role, [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [receiveQuantities, setReceiveQuantities] = useState({});
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    if (!open || !orderId) return;
    let active = true;

    const loadOrder = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await purchaseService.getPurchaseOrder(orderId);
        if (active) {
          setOrder(data);
          const initialQtys = {};
          (data.items || []).forEach((item) => {
            initialQtys[item.id] = item.remainingQuantity;
          });
          setReceiveQuantities(initialQtys);
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load purchase order details').message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadOrder();
    return () => {
      active = false;
    };
  }, [open, orderId]);

  const syncUpdatedOrder = (updated) => {
    setOrder(updated);
    const nextQtys = {};
    (updated.items || []).forEach((item) => {
      nextQtys[item.id] = item.remainingQuantity;
    });
    setReceiveQuantities(nextQtys);
    onOrderChanged?.(updated);
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction || !order) return;
    setSubmittingAction(true);
    try {
      if (confirmAction === 'ORDER') {
        const updated = await purchaseService.markAsOrdered(order.id);
        toast.success(`Purchase order ${updated.poNumber} marked as ORDERED`);
        syncUpdatedOrder(updated);
      } else if (confirmAction === 'CANCEL') {
        const updated = await purchaseService.cancelPurchaseOrder(order.id);
        toast.info(`Purchase order ${updated.poNumber} cancelled`);
        syncUpdatedOrder(updated);
      } else if (confirmAction === 'RECEIVE_ALL') {
        const updated = await purchaseService.receivePurchaseOrder(order.id, null);
        toast.success(`Received all remaining stock for ${updated.poNumber}`);
        syncUpdatedOrder(updated);
      } else if (confirmAction === 'RECEIVE_PARTIAL') {
        const itemsToReceive = (order.items || [])
          .filter((item) => item.remainingQuantity > 0)
          .map((item) => ({
            itemId: item.id,
            quantityToReceive: Number(receiveQuantities[item.id] || 0),
          }))
          .filter((entry) => entry.quantityToReceive > 0);

        if (itemsToReceive.length === 0) {
          toast.warning('Enter at least one quantity greater than 0 to receive');
          setConfirmAction(null);
          setSubmittingAction(false);
          return;
        }
        const updated = await purchaseService.receivePurchaseOrder(order.id, {
          items: itemsToReceive,
        });
        toast.success(`Recorded stock receipt for ${updated.poNumber} (${updated.status})`);
        syncUpdatedOrder(updated);
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to update purchase order').message);
    } finally {
      setSubmittingAction(false);
    }
  };

  const isDraft = order?.status === 'DRAFT';
  const canReceiveOrder =
    canReceive && (order?.status === 'ORDERED' || order?.status === 'PARTIALLY_RECEIVED');
  const canCancelOrder =
    canManage && (order?.status === 'DRAFT' || order?.status === 'ORDERED');

  return (
    <>
      <Drawer
        anchor="right"
        open={open}
        onClose={onClose}
        PaperProps={{ sx: { width: { xs: '100%', sm: 620, md: 680 } } }}
      >
        <Box sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Box>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Typography variant="h6" fontWeight={700} fontFamily="monospace">
                  {order?.poNumber || 'Purchase Order'}
                </Typography>
                {order?.status && (
                  <Chip
                    label={order.status.replace('_', ' ')}
                    size="small"
                    color={PO_STATUS_COLORS[order.status] || 'default'}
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
                      Supplier
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {order.supplierName}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Destination Warehouse
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {order.warehouseCode} — {order.warehouseName}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Order / Expected Date
                    </Typography>
                    <Typography variant="body2">
                      {order.orderDate} {order.expectedDate ? `→ ${order.expectedDate}` : ''}
                    </Typography>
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
                      <TableCell align="right">Ordered</TableCell>
                      <TableCell align="right">Received</TableCell>
                      {canReceiveOrder && <TableCell align="right">Receive Now</TableCell>}
                      <TableCell align="right">Unit Cost</TableCell>
                      <TableCell align="right">Line Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(order.items || []).map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {item.productName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                            {item.productSku} · {item.unitOfMeasure}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">{item.quantityOrdered}</TableCell>
                        <TableCell align="right">
                          {item.quantityReceived} / {item.quantityOrdered}
                        </TableCell>
                        {canReceiveOrder && (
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
                                value={receiveQuantities[item.id] ?? 0}
                                onChange={(e) =>
                                  setReceiveQuantities((prev) => ({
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
                        <TableCell align="right">{formatMoney(item.unitCost, currency)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          {formatMoney(item.lineTotal, currency)}
                        </TableCell>
                      </TableRow>
                    ))}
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
                      onClick={() => setConfirmAction('ORDER')}
                    >
                      Mark as Ordered
                    </Button>
                  </>
                )}

                {canReceiveOrder && (
                  <>
                    <Button
                      variant="outlined"
                      startIcon={<LocalShippingOutlined />}
                      onClick={() => setConfirmAction('RECEIVE_PARTIAL')}
                    >
                      Receive Entered Qty
                    </Button>
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={<LocalShippingOutlined />}
                      onClick={() => setConfirmAction('RECEIVE_ALL')}
                    >
                      Receive All Remaining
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
        <DialogTitle fontWeight={700}>Confirm Purchase Order Action</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {confirmAction === 'ORDER' &&
              `Mark purchase order ${order?.poNumber} as ORDERED? Line items will be locked from further edits.`}
            {confirmAction === 'CANCEL' &&
              `Cancel purchase order ${order?.poNumber}? Cancelled orders cannot be ordered or received.`}
            {confirmAction === 'RECEIVE_ALL' &&
              `Receive all remaining items for ${order?.poNumber} into ${order?.warehouseCode}? This will immediately increment warehouse inventory and record PURCHASE_RECEIPT stock movements.`}
            {confirmAction === 'RECEIVE_PARTIAL' &&
              `Receive the entered quantities for ${order?.poNumber} into ${order?.warehouseCode}? Inventory and stock movement history will update immediately.`}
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
