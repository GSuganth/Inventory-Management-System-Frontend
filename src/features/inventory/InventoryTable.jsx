import { Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import TuneOutlined from '@mui/icons-material/TuneOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import { DataTable } from '../../components/common/DataTable';

export function InventoryTable({
  rows,
  loading,
  error,
  page,
  size,
  totalElements,
  sortBy,
  sortDirection,
  canEditReorder,
  onPageChange,
  onRowsPerPageChange,
  onSortChange,
  onEditReorder,
}) {
  const columns = [
    {
      id: 'warehouseCode',
      label: 'Warehouse',
      sortable: true,
      sortField: 'warehouse.code',
      render: (row) => (
        <div>
          <Typography variant="body2" fontWeight={700} fontFamily="monospace">
            {row.warehouseCode}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.warehouseName}
          </Typography>
        </div>
      ),
    },
    {
      id: 'productName',
      label: 'Product',
      sortable: true,
      sortField: 'product.name',
      render: (row) => (
        <div>
          <Typography variant="body2" fontWeight={600}>
            {row.productName}
          </Typography>
          <Typography variant="caption" color="text.secondary" fontFamily="monospace">
            {row.productSku} · {row.unitOfMeasure}
          </Typography>
        </div>
      ),
    },
    {
      id: 'quantityOnHand',
      label: 'On Hand',
      sortable: true,
      align: 'right',
      render: (row) => (
        <Typography variant="body2" fontWeight={700}>
          {row.quantityOnHand}
        </Typography>
      ),
    },
    {
      id: 'quantityReserved',
      label: 'Reserved',
      align: 'right',
      render: (row) => (
        <Typography variant="body2" color="text.secondary">
          {row.quantityReserved}
        </Typography>
      ),
    },
    {
      id: 'availableQuantity',
      label: 'Available',
      align: 'right',
      render: (row) => (
        <Typography variant="body2" fontWeight={600} color="primary.main">
          {row.availableQuantity}
        </Typography>
      ),
    },
    {
      id: 'reorderLevel',
      label: 'Reorder At',
      sortable: true,
      align: 'right',
      render: (row) => (
        <Typography variant="body2" color="text.secondary">
          {row.reorderLevel}
        </Typography>
      ),
    },
    {
      id: 'lowStock',
      label: 'Stock Status',
      render: (row) =>
        row.lowStock ? (
          <Chip
            icon={<WarningAmberOutlined fontSize="small" />}
            label="Low Stock"
            size="small"
            color="warning"
          />
        ) : (
          <Chip label="Healthy" size="small" color="success" variant="outlined" />
        ),
    },
    ...(canEditReorder
      ? [
          {
            id: 'actions',
            label: 'Reorder',
            align: 'right',
            render: (row) => (
              <Stack direction="row" justifyContent="flex-end">
                <Tooltip title="Edit reorder level">
                  <IconButton size="small" onClick={() => onEditReorder(row)}>
                    <TuneOutlined fontSize="small" />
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
      emptyMessage="No inventory records yet. Use 'Adjust Stock' to add initial stock to a warehouse."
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
