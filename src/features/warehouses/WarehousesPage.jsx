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
import { warehouseService } from '../../services/warehouseService';
import { parseApiError } from '../../utils/errorParser';
import { hasAnyRole, ROLES } from '../../utils/roles';
import { WarehouseFormDialog } from './WarehouseFormDialog';
import { WarehousesTable } from './WarehousesTable';

export function WarehousesPage() {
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
  const [sortBy, setSortBy] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [deletingWarehouse, setDeletingWarehouse] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadWarehouses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        size,
        sort: `${sortBy},${sortDirection}`,
        ...(searchQuery ? { search: searchQuery } : {}),
        ...(statusFilter !== '' ? { active: statusFilter === 'true' } : {}),
      };
      const data = await warehouseService.listWarehouses(params);
      setRows(data.content || []);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load warehouses').message);
    } finally {
      setLoading(false);
    }
  }, [page, size, sortBy, sortDirection, searchQuery, statusFilter]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    setSearchQuery((prev) => {
      if (prev === trimmed) return prev;
      setPage(0);
      return trimmed;
    });
  }, [debouncedSearch]);

  useEffect(() => {
    loadWarehouses();
  }, [loadWarehouses]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    setSearchQuery(searchInput.trim());
  };

  const handleSortChange = (field) => {
    if (sortBy === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
    setPage(0);
  };

  const handleConfirmDelete = async () => {
    if (!deletingWarehouse) return;
    setDeleting(true);
    try {
      await warehouseService.deleteWarehouse(deletingWarehouse.id);
      toast.success(`Deleted warehouse "${deletingWarehouse.name}"`);
      setDeletingWarehouse(null);
      loadWarehouses();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to delete warehouse').message);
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
            Warehouses
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage storage locations and default fulfillment warehouses for {activeOrganization?.name}.
          </Typography>
        </Box>

        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddOutlined />}
            onClick={() => {
              setEditingWarehouse(null);
              setFormOpen(true);
            }}
          >
            New Warehouse
          </Button>
        )}
      </Stack>

      <Paper elevation={0} variant="outlined" sx={{ p: 2.5 }}>
        <Stack spacing={2.5}>
          <Stack
            component="form"
            onSubmit={handleSearch}
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
          >
            <TextField
              size="small"
              placeholder="Search by warehouse code, name, or address..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{ flexGrow: 1 }}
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
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="true">Active</MenuItem>
              <MenuItem value="false">Inactive</MenuItem>
            </TextField>

            <Button type="submit" variant="outlined" startIcon={<SearchOutlined />}>
              Search
            </Button>
          </Stack>

          <WarehousesTable
            rows={rows}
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
            onEdit={(row) => {
              setEditingWarehouse(row);
              setFormOpen(true);
            }}
            onDelete={setDeletingWarehouse}
          />
        </Stack>
      </Paper>

      <WarehouseFormDialog
        open={formOpen}
        warehouse={editingWarehouse}
        onClose={() => {
          setFormOpen(false);
          setEditingWarehouse(null);
        }}
        onSaved={loadWarehouses}
      />

      <Dialog open={Boolean(deletingWarehouse)} onClose={() => setDeletingWarehouse(null)}>
        <DialogTitle fontWeight={700}>Delete Warehouse</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete <strong>{deletingWarehouse?.name}</strong> (
            {deletingWarehouse?.code})? Warehouses with recorded stock movements cannot be deleted.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeletingWarehouse(null)} color="inherit" disabled={deleting}>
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
