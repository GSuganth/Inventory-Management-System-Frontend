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
import { categoryService } from '../../services/categoryService';
import { productService } from '../../services/productService';
import { parseApiError } from '../../utils/errorParser';
import { hasAnyRole, ROLES } from '../../utils/roles';
import { ProductFormDialog } from './ProductFormDialog';
import { ProductsTable } from './ProductsTable';

export function ProductsPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const canManage = hasAnyRole(activeOrganization?.role, [
    ROLES.OWNER,
    ROLES.ADMIN,
    ROLES.MANAGER,
  ]);

  const [rows, setRows] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState('desc');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProductsAndCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        size,
        sort: `${sortBy},${sortDirection}`,
        ...(searchQuery ? { search: searchQuery } : {}),
        ...(categoryFilter ? { categoryId: categoryFilter } : {}),
        ...(statusFilter !== '' ? { active: statusFilter === 'true' } : {}),
      };
      const [productsData, categoriesData] = await Promise.all([
        productService.listProducts(params),
        categoryService.listOptions(),
      ]);
      setRows(productsData.content || []);
      setTotalElements(productsData.totalElements || 0);
      setCategoryOptions(categoriesData || []);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load products').message);
    } finally {
      setLoading(false);
    }
  }, [page, size, sortBy, sortDirection, searchQuery, categoryFilter, statusFilter]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    setSearchQuery((prev) => {
      if (prev === trimmed) return prev;
      setPage(0);
      return trimmed;
    });
  }, [debouncedSearch]);

  useEffect(() => {
    loadProductsAndCategories();
  }, [loadProductsAndCategories]);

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
    if (!deletingProduct) return;
    setDeleting(true);
    try {
      await productService.deleteProduct(deletingProduct.id);
      toast.success(`Deleted product "${deletingProduct.name}"`);
      setDeletingProduct(null);
      loadProductsAndCategories();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to delete product').message);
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
            Products
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage SKUs, pricing, units, and reorder thresholds for {activeOrganization?.name}.
          </Typography>
        </Box>

        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddOutlined />}
            onClick={() => {
              setEditingProduct(null);
              setFormOpen(true);
            }}
          >
            New Product
          </Button>
        )}
      </Stack>

      <Paper elevation={0} variant="outlined" sx={{ p: 2.5 }}>
        <Stack spacing={2.5}>
          <Stack
            component="form"
            onSubmit={handleSearch}
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
          >
            <TextField
              size="small"
              placeholder="Search by product name, SKU, or barcode..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{ flexGrow: 1 }}
            />

            <TextField
              select
              size="small"
              label="Category"
              value={categoryFilter}
              onChange={(e) => {
                setPage(0);
                setCategoryFilter(e.target.value);
              }}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">All Categories</MenuItem>
              {categoryOptions.map((cat) => (
                <MenuItem key={cat.id} value={cat.id}>
                  {cat.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setPage(0);
                setStatusFilter(e.target.value);
              }}
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="true">Active</MenuItem>
              <MenuItem value="false">Inactive</MenuItem>
            </TextField>

            <Button type="submit" variant="outlined" startIcon={<SearchOutlined />}>
              Search
            </Button>
          </Stack>

          <ProductsTable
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
            onEdit={(row) => {
              setEditingProduct(row);
              setFormOpen(true);
            }}
            onDelete={setDeletingProduct}
          />
        </Stack>
      </Paper>

      <ProductFormDialog
        open={formOpen}
        product={editingProduct}
        categoryOptions={categoryOptions}
        currency={activeOrganization?.baseCurrency}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
        }}
        onSaved={loadProductsAndCategories}
      />

      <Dialog open={Boolean(deletingProduct)} onClose={() => setDeletingProduct(null)}>
        <DialogTitle fontWeight={700}>Delete Product</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete <strong>{deletingProduct?.name}</strong> (SKU:{' '}
            {deletingProduct?.sku})?
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeletingProduct(null)} color="inherit" disabled={deleting}>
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
