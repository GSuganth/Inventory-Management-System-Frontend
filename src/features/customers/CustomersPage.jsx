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
import { customerService } from '../../services/customerService';
import { parseApiError } from '../../utils/errorParser';
import { hasAnyRole, ROLES } from '../../utils/roles';
import { CustomerFormDialog } from './CustomerFormDialog';
import { CustomersTable } from './CustomersTable';

export function CustomersPage() {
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
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deletingCustomer, setDeletingCustomer] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCustomers = useCallback(async () => {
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
      const data = await customerService.listCustomers(params);
      setRows(data.content || []);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load customers').message);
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
    loadCustomers();
  }, [loadCustomers]);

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
    if (!deletingCustomer) return;
    setDeleting(true);
    try {
      await customerService.deleteCustomer(deletingCustomer.id);
      toast.success(`Deleted customer "${deletingCustomer.name}"`);
      setDeletingCustomer(null);
      loadCustomers();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to delete customer').message);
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
            Customers
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage client contacts, billing details, and shipping addresses for {activeOrganization?.name}.
          </Typography>
        </Box>

        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddOutlined />}
            onClick={() => {
              setEditingCustomer(null);
              setFormOpen(true);
            }}
          >
            New Customer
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
              placeholder="Search by customer name, email, or phone..."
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

          <CustomersTable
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
              setEditingCustomer(row);
              setFormOpen(true);
            }}
            onDelete={setDeletingCustomer}
          />
        </Stack>
      </Paper>

      <CustomerFormDialog
        open={formOpen}
        customer={editingCustomer}
        onClose={() => {
          setFormOpen(false);
          setEditingCustomer(null);
        }}
        onSaved={loadCustomers}
      />

      <Dialog open={Boolean(deletingCustomer)} onClose={() => setDeletingCustomer(null)}>
        <DialogTitle fontWeight={700}>Delete Customer</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete <strong>{deletingCustomer?.name}</strong>?
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeletingCustomer(null)} color="inherit" disabled={deleting}>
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
