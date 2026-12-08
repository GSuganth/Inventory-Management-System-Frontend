import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddOutlined from '@mui/icons-material/AddOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { productService } from '../../services/productService';
import { purchaseService } from '../../services/purchaseService';
import { supplierService } from '../../services/supplierService';
import { warehouseService } from '../../services/warehouseService';
import { parseApiError } from '../../utils/errorParser';
import { hasAnyRole, ROLES } from '../../utils/roles';
import { PO_STATUSES } from './purchaseConstants';
import { PurchaseOrderDetailDrawer } from './PurchaseOrderDetailDrawer';
import { PurchaseOrderFormDialog } from './PurchaseOrderFormDialog';
import { PurchaseOrdersTable } from './PurchaseOrdersTable';

export function PurchaseOrdersPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const canManage = hasAnyRole(activeOrganization?.role, [
    ROLES.OWNER,
    ROLES.ADMIN,
    ROLES.MANAGER,
  ]);

  const [rows, setRows] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sortBy, setSortBy] = useState('orderDate');
  const [sortDirection, setSortDirection] = useState('desc');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [viewingOrderId, setViewingOrderId] = useState(null);
  const [deletingOrder, setDeletingOrder] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadReferenceData = useCallback(async () => {
    try {
      const [supOpts, whOpts, prodPage] = await Promise.all([
        supplierService.listOptions(),
        warehouseService.listOptions(),
        productService.listProducts({ active: true, page: 0, size: 200, sort: 'name,asc' }),
      ]);
      setSuppliers(supOpts || []);
      setWarehouses(whOpts || []);
      setProducts(prodPage?.content || []);
    } catch {
      // Main list surfaces API errors
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        size,
        sort: `${sortBy},${sortDirection}`,
        ...(searchQuery ? { search: searchQuery } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(supplierFilter ? { supplierId: supplierFilter } : {}),
        ...(warehouseFilter ? { warehouseId: warehouseFilter } : {}),
        ...(fromDate ? { fromDate } : {}),
        ...(toDate ? { toDate } : {}),
      };
      const data = await purchaseService.listPurchaseOrders(params);
      setRows(data.content || []);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load purchase orders').message);
    } finally {
      setLoading(false);
    }
  }, [page, size, sortBy, sortDirection, searchQuery, statusFilter, supplierFilter, warehouseFilter, fromDate, toDate]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    setSearchQuery((prev) => {
      if (prev === trimmed) return prev;
      setPage(0);
      return trimmed;
    });
  }, [debouncedSearch]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleSortChange = (field) => {
    if (sortBy === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
    setPage(0);
  };

  const handleOpenEdit = async (summaryRow) => {
    try {
      const detail = await purchaseService.getPurchaseOrder(summaryRow.id);
      setEditingOrder(detail);
      setFormOpen(true);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load purchase order for editing').message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingOrder) return;
    setDeleting(true);
    try {
      await purchaseService.deletePurchaseOrder(deletingOrder.id);
      toast.success(`Deleted draft purchase order ${deletingOrder.poNumber}`);
      setDeletingOrder(null);
      loadOrders();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to delete purchase order').message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        gap={2}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Purchase Orders
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Create supplier purchase orders, submit orders, and receive stock into warehouses.
          </Typography>
        </Box>

        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddOutlined />}
            disabled={suppliers.length === 0 || warehouses.length === 0 || products.length === 0}
            onClick={() => {
              setEditingOrder(null);
              setFormOpen(true);
            }}
          >
            New Purchase Order
          </Button>
        )}
      </Stack>

      <Paper elevation={0} variant="outlined" sx={{ p: 2.5 }}>
        <Stack spacing={2.5}>
          <Stack
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(0);
              setSearchQuery(searchInput.trim());
            }}
            direction={{ xs: 'column', lg: 'row' }}
            spacing={1.5}
            flexWrap="wrap"
          >
            <TextField
              size="small"
              placeholder="Search PO #, supplier, or warehouse..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{ flexGrow: 1, minWidth: 200 }}
            />

            <TextField
              select
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setPage(0);
                setStatusFilter(e.target.value);
              }}
              sx={{ minWidth: 165 }}
            >
              <MenuItem value="">All Statuses</MenuItem>
              {PO_STATUSES.map((st) => (
                <MenuItem key={st} value={st}>
                  {st.replace('_', ' ')}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label="Supplier"
              value={supplierFilter}
              onChange={(e) => {
                setPage(0);
                setSupplierFilter(e.target.value);
              }}
              sx={{ minWidth: 170 }}
            >
              <MenuItem value="">All Suppliers</MenuItem>
              {suppliers.map((sup) => (
                <MenuItem key={sup.id} value={sup.id}>
                  {sup.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label="Warehouse"
              value={warehouseFilter}
              onChange={(e) => {
                setPage(0);
                setWarehouseFilter(e.target.value);
              }}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="">All Warehouses</MenuItem>
              {warehouses.map((wh) => (
                <MenuItem key={wh.id} value={wh.id}>
                  {wh.code}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              size="small"
              label="From"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={fromDate}
              onChange={(e) => {
                setPage(0);
                setFromDate(e.target.value);
              }}
              sx={{ width: 145 }}
            />

            <TextField
              size="small"
              label="To"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={toDate}
              onChange={(e) => {
                setPage(0);
                setToDate(e.target.value);
              }}
              sx={{ width: 145 }}
            />

            <Button type="submit" variant="outlined" startIcon={<SearchOutlined />}>
              Filter
            </Button>
          </Stack>

          <PurchaseOrdersTable
            rows={rows}
            currency={activeOrganization?.baseCurrency}
            loading={loading}
            error={error}
            page={page}
            size={size}
            totalElements={totalElements}
            sortBy={sortBy}
            sortDirection={sortDirection}
            canManage={canManage}
            onPageChange={setPage}
            onRowsPerPageChange={(nextSize) => {
              setSize(nextSize);
              setPage(0);
            }}
            onSortChange={handleSortChange}
            onView={(row) => setViewingOrderId(row.id)}
            onEdit={handleOpenEdit}
            onDelete={setDeletingOrder}
          />
        </Stack>
      </Paper>

      <PurchaseOrderFormDialog
        open={formOpen}
        order={editingOrder}
        suppliers={suppliers}
        warehouses={warehouses}
        products={products}
        currency={activeOrganization?.baseCurrency}
        onClose={() => {
          setFormOpen(false);
          setEditingOrder(null);
        }}
        onSaved={loadOrders}
      />

      <PurchaseOrderDetailDrawer
        orderId={viewingOrderId}
        open={Boolean(viewingOrderId)}
        currency={activeOrganization?.baseCurrency}
        onClose={() => setViewingOrderId(null)}
        onEditDraft={(detailOrder) => {
          setEditingOrder(detailOrder);
          setFormOpen(true);
        }}
        onOrderChanged={loadOrders}
      />

      <Dialog open={Boolean(deletingOrder)} onClose={() => setDeletingOrder(null)}>
        <DialogTitle fontWeight={700}>Delete Draft Purchase Order</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete draft purchase order{' '}
            <strong>{deletingOrder?.poNumber}</strong>?
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeletingOrder(null)} color="inherit" disabled={deleting}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            color="error"
            variant="contained"
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
