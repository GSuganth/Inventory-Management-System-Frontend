import { Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditOutlined from '@mui/icons-material/EditOutlined';
import { DataTable } from '../../components/common/DataTable';

export function CustomersTable({
  rows,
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
      id: 'name',
      label: 'Customer',
      sortable: true,
      render: (row) => (
        <Typography variant="body2" fontWeight={600}>
          {row.name}
        </Typography>
      ),
    },
    {
      id: 'email',
      label: 'Email & Phone',
      sortable: true,
      render: (row) => (
        <div>
          <Typography variant="body2">{row.email || '—'}</Typography>
          {row.phone && (
            <Typography variant="caption" color="text.secondary">
              {row.phone}
            </Typography>
          )}
        </div>
      ),
    },
    {
      id: 'billingAddress',
      label: 'Billing Address',
      render: (row) => (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            maxWidth: 240,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {row.billingAddress || '—'}
        </Typography>
      ),
    },
    {
      id: 'shippingAddress',
      label: 'Shipping Address',
      render: (row) => (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            maxWidth: 240,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {row.shippingAddress || '—'}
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
                <Tooltip title="Edit customer">
                  <IconButton size="small" onClick={() => onEdit(row)}>
                    <EditOutlined fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete customer">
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
      emptyMessage="No customers found. Add a customer to track sales orders."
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
