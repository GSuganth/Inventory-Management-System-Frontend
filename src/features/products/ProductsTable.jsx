import { Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditOutlined from '@mui/icons-material/EditOutlined';
import { DataTable } from '../../components/common/DataTable';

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

export function ProductsTable({
  rows,
  currency,
  loading,
  error,
  page,
  size,
  totalElements,
  sortBy,
  sortDirection,
  canManage,
  onPageChange,
  onRowsPerPageChange,
  onSortChange,
  onEdit,
  onDelete,
}) {
  const columns = [
    {
      id: 'sku',
      label: 'SKU',
      sortable: true,
      render: (row) => (
        <Typography variant="body2" fontWeight={700} fontFamily="monospace">
          {row.sku}
        </Typography>
      ),
    },
    {
      id: 'name',
      label: 'Product',
      sortable: true,
      render: (row) => (
        <div>
          <Typography variant="body2" fontWeight={600}>
            {row.name}
          </Typography>
          {row.barcode && (
            <Typography variant="caption" color="text.secondary">
              Barcode: {row.barcode}
            </Typography>
          )}
        </div>
      ),
    },
    {
      id: 'categoryName',
      label: 'Category',
      render: (row) =>
        row.categoryName ? (
          <Chip label={row.categoryName} size="small" variant="outlined" />
        ) : (
          <Typography variant="caption" color="text.secondary">
            Uncategorized
          </Typography>
        ),
    },
    {
      id: 'unitOfMeasure',
      label: 'Unit',
      render: (row) => <Chip label={row.unitOfMeasure} size="small" />,
    },
    {
      id: 'costPrice',
      label: 'Cost',
      sortable: true,
      align: 'right',
      render: (row) => (
        <Typography variant="body2">{formatMoney(row.costPrice, currency)}</Typography>
      ),
    },
    {
      id: 'sellingPrice',
      label: 'Price',
      sortable: true,
      align: 'right',
      render: (row) => (
        <Typography variant="body2" fontWeight={600}>
          {formatMoney(row.sellingPrice, currency)}
        </Typography>
      ),
    },
    {
      id: 'defaultReorderLevel',
      label: 'Reorder At',
      align: 'right',
      render: (row) => (
        <Typography variant="body2" color="text.secondary">
          {row.defaultReorderLevel}
        </Typography>
      ),
    },
    {
      id: 'active',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <Chip
          label={row.active ? 'Active' : 'Inactive'}
          size="small"
          color={row.active ? 'success' : 'default'}
          variant="outlined"
        />
      ),
    },
    ...(canManage
      ? [
          {
            id: 'actions',
            label: 'Actions',
            align: 'right',
            render: (row) => (
              <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                <Tooltip title="Edit product">
                  <IconButton size="small" onClick={() => onEdit(row)}>
                    <EditOutlined fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete product">
                  <IconButton size="small" color="error" onClick={() => onDelete(row)}>
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            ),
          },
        ]
      : []),
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      loading={loading}
      error={error}
      emptyMessage="No products match your search or filters."
      page={page}
      size={size}
      totalElements={totalElements}
      sortBy={sortBy}
      sortDirection={sortDirection}
      onPageChange={onPageChange}
      onRowsPerPageChange={onRowsPerPageChange}
      onSortChange={onSortChange}
    />
  );
}
