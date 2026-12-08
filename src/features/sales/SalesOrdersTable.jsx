import { Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditOutlined from '@mui/icons-material/EditOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import { DataTable } from '../../components/common/DataTable';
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

export function SalesOrdersTable({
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
  onView,
  onEdit,
  onDelete,
}) {
  const columns = [
    {
      id: 'soNumber',
      label: 'SO #',
      sortable: true,
      render: (row) => (
        <Typography variant="body2" fontWeight={700} fontFamily="monospace">
          {row.soNumber}
        </Typography>
      ),
    },
    {
      id: 'customerName',
      label: 'Customer',
      sortable: true,
      sortField: 'customer.name',
      render: (row) => (
        <Typography variant="body2" fontWeight={600}>
          {row.customerName}
        </Typography>
      ),
    },
    {
      id: 'warehouseCode',
      label: 'Warehouse',
      render: (row) => (
        <Typography variant="body2">
          <Typography component="span" variant="body2" fontWeight={700} fontFamily="monospace">
            {row.warehouseCode}
          </Typography>{' '}
          · {row.warehouseName}
        </Typography>
      ),
    },
    {
      id: 'orderDate',
      label: 'Order Date',
      sortable: true,
      render: (row) => (
        <Typography variant="body2" color="text.secondary">
          {row.orderDate}
        </Typography>
      ),
    },
    {
      id: 'totalAmount',
      label: 'Total',
      sortable: true,
      align: 'right',
      render: (row) => (
        <Typography variant="body2" fontWeight={700}>
          {formatMoney(row.totalAmount, currency)}
        </Typography>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <Chip
          label={row.status.replace('_', ' ')}
          size="small"
          color={SO_STATUS_COLORS[row.status] || 'default'}
          variant={row.status === 'DRAFT' ? 'outlined' : 'filled'}
        />
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => {
        const isDraft = row.status === 'DRAFT';
        return (
          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
            <Tooltip title="View details & fulfill order">
              <IconButton size="small" onClick={() => onView(row)}>
                <VisibilityOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
            {canManage && isDraft && (
              <>
                <Tooltip title="Edit draft">
                  <IconButton size="small" onClick={() => onEdit(row)}>
                    <EditOutlined fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete draft">
                  <IconButton size="small" color="error" onClick={() => onDelete(row)}>
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            )}
          </Stack>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      loading={loading}
      error={error}
      emptyMessage="No sales orders found. Create a sales order to fulfill customer demand."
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
