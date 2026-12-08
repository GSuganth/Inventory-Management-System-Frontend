import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import CompareArrowsOutlined from '@mui/icons-material/CompareArrowsOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import SwapVertOutlined from '@mui/icons-material/SwapVertOutlined';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { inventoryService } from '../../services/inventoryService';
import { productService } from '../../services/productService';
import { warehouseService } from '../../services/warehouseService';
import { parseApiError } from '../../utils/errorParser';
import { hasAnyRole, ROLES } from '../../utils/roles';
import { AdjustStockDialog } from './AdjustStockDialog';
import { InventoryTable } from './InventoryTable';
import { ReorderLevelDialog } from './ReorderLevelDialog';
import { StockMovementsTable } from './StockMovementsTable';
import { TransferStockDialog } from './TransferStockDialog';

const MOVEMENT_TYPES = [
  'ADJUSTMENT_IN',
  'ADJUSTMENT_OUT',
  'TRANSFER_IN',
  'TRANSFER_OUT',
  'PURCHASE_RECEIPT',
  'SALES_SHIPMENT',
  'RETURN_IN',
];

export function InventoryPage() {
  const { activeOrganization } = useAuth();
  const role = activeOrganization?.role;
  const canOperate = hasAnyRole(role, [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]);
  const canEditReorder = hasAnyRole(role, [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER]);

  const [tab, setTab] = useState(0);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);

  // Inventory stock levels state
  const [invRows, setInvRows] = useState([]);
  const [invTotal, setInvTotal] = useState(0);
  const [invPage, setInvPage] = useState(0);
  const [invSize, setInvSize] = useState(10);
  const [invSortBy, setInvSortBy] = useState('updatedAt');
  const [invSortDirection, setInvSortDirection] = useState('desc');
  const [invSearchInput, setInvSearchInput] = useState('');
  const [invSearchQuery, setInvSearchQuery] = useState('');
  const debouncedInvSearch = useDebounce(invSearchInput, 350);
  const [invWarehouseFilter, setInvWarehouseFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [invLoading, setInvLoading] = useState(true);
  const [invError, setInvError] = useState('');

  // Stock movements state
  const [movRows, setMovRows] = useState([]);
  const [movTotal, setMovTotal] = useState(0);
  const [movPage, setMovPage] = useState(0);
  const [movSize, setMovSize] = useState(10);
  const [movSearchInput, setMovSearchInput] = useState('');
  const [movSearchQuery, setMovSearchQuery] = useState('');
  const debouncedMovSearch = useDebounce(movSearchInput, 350);
  const [movWarehouseFilter, setMovWarehouseFilter] = useState('');
  const [movTypeFilter, setMovTypeFilter] = useState('');
  const [movLoading, setMovLoading] = useState(false);
  const [movError, setMovError] = useState('');

  // Dialogs
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editingReorderItem, setEditingReorderItem] = useState(null);

  const loadReferenceData = useCallback(async () => {
    try {
      const [whOptions, prodPage] = await Promise.all([
        warehouseService.listOptions(),
        productService.listProducts({ active: true, page: 0, size: 200, sort: 'name,asc' }),
      ]);
      setWarehouses(whOptions || []);
      setProducts(prodPage?.content || []);
    } catch {
      // Errors on main tables surface cleanly
    }
  }, []);

  const loadInventory = useCallback(async () => {
    setInvLoading(true);
    setInvError('');
    try {
      const params = {
        page: invPage,
        size: invSize,
        sort: `${invSortBy},${invSortDirection}`,
        ...(invSearchQuery ? { search: invSearchQuery } : {}),
        ...(invWarehouseFilter ? { warehouseId: invWarehouseFilter } : {}),
        ...(lowStockOnly ? { lowStockOnly: true } : {}),
      };
      const data = await inventoryService.listInventory(params);
      setInvRows(data.content || []);
      setInvTotal(data.totalElements || 0);
    } catch (err) {
      setInvError(parseApiError(err, 'Failed to load inventory').message);
    } finally {
      setInvLoading(false);
    }
  }, [invPage, invSize, invSortBy, invSortDirection, invSearchQuery, invWarehouseFilter, lowStockOnly]);

  const loadMovements = useCallback(async () => {
    setMovLoading(true);
    setMovError('');
    try {
      const params = {
        page: movPage,
        size: movSize,
        sort: 'createdAt,desc',
        ...(movSearchQuery ? { search: movSearchQuery } : {}),
        ...(movWarehouseFilter ? { warehouseId: movWarehouseFilter } : {}),
        ...(movTypeFilter ? { movementType: movTypeFilter } : {}),
      };
      const data = await inventoryService.listMovements(params);
      setMovRows(data.content || []);
      setMovTotal(data.totalElements || 0);
    } catch (err) {
      setMovError(parseApiError(err, 'Failed to load stock movements').message);
    } finally {
      setMovLoading(false);
    }
  }, [movPage, movSize, movSearchQuery, movWarehouseFilter, movTypeFilter]);

  useEffect(() => {
    const trimmed = debouncedInvSearch.trim();
    setInvSearchQuery((prev) => {
      if (prev === trimmed) return prev;
      setInvPage(0);
      return trimmed;
    });
  }, [debouncedInvSearch]);

  useEffect(() => {
    const trimmed = debouncedMovSearch.trim();
    setMovSearchQuery((prev) => {
      if (prev === trimmed) return prev;
      setMovPage(0);
      return trimmed;
    });
  }, [debouncedMovSearch]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    if (tab === 0) {
      loadInventory();
    } else {
      loadMovements();
    }
  }, [tab, loadInventory, loadMovements]);

  const refreshActiveTab = () => {
    loadInventory();
    if (tab === 1) {
      loadMovements();
    }
  };

  const handleInvSortChange = (field) => {
    if (invSortBy === field) {
      setInvSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setInvSortBy(field);
      setInvSortDirection('asc');
    }
    setInvPage(0);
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
            Inventory & Stock Ledger
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Track real-time warehouse stock levels, adjustments, transfers, and movement history.
          </Typography>
        </Box>

        {canOperate && (
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            <Button
              variant="outlined"
              startIcon={<CompareArrowsOutlined />}
              disabled={warehouses.length < 2 || products.length === 0}
              onClick={() => setTransferOpen(true)}
            >
              Transfer Stock
            </Button>
            <Button
              variant="contained"
              startIcon={<SwapVertOutlined />}
              disabled={warehouses.length === 0 || products.length === 0}
              onClick={() => setAdjustOpen(true)}
            >
              Adjust Stock
            </Button>
          </Stack>
        )}
      </Stack>

      <Paper elevation={0} variant="outlined">
        <Tabs
          value={tab}
          onChange={(_, next) => setTab(next)}
          sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
        >
          <Tab label="Stock Levels" />
          <Tab label="Movement History" />
        </Tabs>

        {tab === 0 ? (
          <Box sx={{ p: 2.5 }}>
            <Stack spacing={2.5}>
              <Stack
                component="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  setInvPage(0);
                  setInvSearchQuery(invSearchInput.trim());
                }}
                direction={{ xs: 'column', md: 'row' }}
                spacing={1.5}
                alignItems={{ md: 'center' }}
              >
                <TextField
                  size="small"
                  placeholder="Search by product name, SKU, or warehouse..."
                  value={invSearchInput}
                  onChange={(e) => setInvSearchInput(e.target.value)}
                  sx={{ flexGrow: 1 }}
                />

                <TextField
                  select
                  size="small"
                  label="Warehouse"
                  value={invWarehouseFilter}
                  onChange={(e) => {
                    setInvPage(0);
                    setInvWarehouseFilter(e.target.value);
                  }}
                  sx={{ minWidth: 190 }}
                >
                  <MenuItem value="">All Warehouses</MenuItem>
                  {warehouses.map((wh) => (
                    <MenuItem key={wh.id} value={wh.id}>
                      {wh.code} — {wh.name}
                    </MenuItem>
                  ))}
                </TextField>

                <FormControlLabel
                  control={
                    <Switch
                      checked={lowStockOnly}
                      onChange={(e) => {
                        setInvPage(0);
                        setLowStockOnly(e.target.checked);
                      }}
                    />
                  }
                  label="Low Stock Only"
                  sx={{ whiteSpace: 'nowrap' }}
                />

                <Button type="submit" variant="outlined" startIcon={<SearchOutlined />}>
                  Search
                </Button>
              </Stack>

              <InventoryTable
                rows={invRows}
                loading={invLoading}
                error={invError}
                page={invPage}
                size={invSize}
                totalElements={invTotal}
                sortBy={invSortBy}
                sortDirection={invSortDirection}
                canEditReorder={canEditReorder}
                onPageChange={setInvPage}
                onRowsPerPageChange={(nextSize) => {
                  setInvSize(nextSize);
                  setInvPage(0);
                }}
                onSortChange={handleInvSortChange}
                onEditReorder={setEditingReorderItem}
              />
            </Stack>
          </Box>
        ) : (
          <Box sx={{ p: 2.5 }}>
            <Stack spacing={2.5}>
              <Stack
                component="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  setMovPage(0);
                  setMovSearchQuery(movSearchInput.trim());
                }}
                direction={{ xs: 'column', md: 'row' }}
                spacing={1.5}
              >
                <TextField
                  size="small"
                  placeholder="Search by product, SKU, warehouse, or reason..."
                  value={movSearchInput}
                  onChange={(e) => setMovSearchInput(e.target.value)}
                  sx={{ flexGrow: 1 }}
                />

                <TextField
                  select
                  size="small"
                  label="Warehouse"
                  value={movWarehouseFilter}
                  onChange={(e) => {
                    setMovPage(0);
                    setMovWarehouseFilter(e.target.value);
                  }}
                  sx={{ minWidth: 180 }}
                >
                  <MenuItem value="">All Warehouses</MenuItem>
                  {warehouses.map((wh) => (
                    <MenuItem key={wh.id} value={wh.id}>
                      {wh.code} — {wh.name}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  size="small"
                  label="Movement Type"
                  value={movTypeFilter}
                  onChange={(e) => {
                    setMovPage(0);
                    setMovTypeFilter(e.target.value);
                  }}
                  sx={{ minWidth: 185 }}
                >
                  <MenuItem value="">All Types</MenuItem>
                  {MOVEMENT_TYPES.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type}
                    </MenuItem>
                  ))}
                </TextField>

                <Button type="submit" variant="outlined" startIcon={<SearchOutlined />}>
                  Filter
                </Button>
              </Stack>

              <StockMovementsTable
                rows={movRows}
                loading={movLoading}
                error={movError}
                page={movPage}
                size={movSize}
                totalElements={movTotal}
                onPageChange={setMovPage}
                onRowsPerPageChange={(nextSize) => {
                  setMovSize(nextSize);
                  setMovPage(0);
                }}
              />
            </Stack>
          </Box>
        )}
      </Paper>

      <AdjustStockDialog
        open={adjustOpen}
        warehouses={warehouses}
        products={products}
        initialSelection={invWarehouseFilter ? { warehouseId: invWarehouseFilter } : null}
        onClose={() => setAdjustOpen(false)}
        onAdjusted={refreshActiveTab}
      />

      <TransferStockDialog
        open={transferOpen}
        warehouses={warehouses}
        products={products}
        onClose={() => setTransferOpen(false)}
        onTransferred={refreshActiveTab}
      />

      <ReorderLevelDialog
        item={editingReorderItem}
        open={Boolean(editingReorderItem)}
        onClose={() => setEditingReorderItem(null)}
        onUpdated={loadInventory}
      />
    </Stack>
  );
}
