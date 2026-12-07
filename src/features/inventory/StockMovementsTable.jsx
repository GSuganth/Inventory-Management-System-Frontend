import { Chip, Typography } from '@mui/material';
import { DataTable } from '../../components/common/DataTable';

const MOVEMENT_COLORS = {
  PURCHASE_RECEIPT: 'success',
  ADJUSTMENT_IN: 'success',
  TRANSFER_IN: 'info',
  RETURN_IN: 'success',
  SALES_SHIPMENT: 'warning',
  ADJUSTMENT_OUT: 'error',
  TRANSFER_OUT: 'warning',
};

export function StockMovementsTable({
  rows,
  loading,
  error,
  page,
  size,
  totalElements,
  onPageChange,
  onRowsPerPageChange,
}) {
  const columns = [
    {
      id: 'createdAt',
      label: 'Timestamp',
      render: (row) => (
        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
          {new Date(row.createdAt).toLocaleString()}
        </Typography>
      ),
    },
    {
      id: 'warehouseCode',
      label: 'Warehouse',
      render: (row) => (
        <Typography variant="body2" fontWeight={600} fontFamily="monospace">
          {row.warehouseCode}
        </Typography>
      ),
    },
    {
      id: 'productName',
      label: 'Product',
      render: (row) => (
        <div>
          <Typography variant="body2" fontWeight={600}>
            {row.productName}
          </Typography>
          <Typography variant="caption" color="text.secondary" fontFamily="monospace">
            {row.productSku}
          </Typography>
        </div>
      ),
    },
    {
      id: 'movementType',
      label: 'Type',
      render: (row) => (
        <Chip
          label={row.movementType}
          size="small"
          color={MOVEMENT_COLORS[row.movementType] || 'default'}
          variant="outlined"
        />
      ),
    },
    {
      id: 'quantityDelta',
      label: 'Change',
      align: 'right',
      render: (row) => (
        <Typography
          variant="body2"
          fontWeight={700}
          color={row.quantityDelta > 0 ? 'success.main' : 'error.main'}
        >
          {row.quantityDelta > 0 ? `+${row.quantityDelta}` : row.quantityDelta}
        </Typography>
      ),
    },
    {
      id: 'beforeAfter',
      label: 'Before → After',
      align: 'right',
      render: (row) => (
        <Typography variant="body2" color="text.secondary">
          {row.quantityBefore} → <strong>{row.quantityAfter}</strong>
        </Typography>
      ),
    },
    {
      id: 'referenceType',
      label: 'Reference',
      render: (row) => <Chip label={row.referenceType} size="small" />,
    },
    {
      id: 'reason',
      label: 'Reason',
      render: (row) => (
        <Typography variant="body2" color="text.secondary">
          {row.reason || '—'}
        </Typography>
      ),
    },
    {
      id: 'performedByEmail',
      label: 'By',
      render: (row) => (
        <Typography variant="caption" color="text.secondary">
          {row.performedByName}
        </Typography>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      loading={loading}
      error={error}
      emptyMessage="No stock movements recorded yet."
      page={page}
      size={size}
      totalElements={totalElements}
      onPageChange={onPageChange}
      onRowsPerPageChange={onRowsPerPageChange}
    />
  );
}
