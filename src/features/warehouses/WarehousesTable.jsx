import { Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditOutlined from '@mui/icons-material/EditOutlined';
import { DataTable } from '../../components/common/DataTable';

export function WarehousesTable({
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
      id: 'code',
      label: 'Code',
      sortable: true,
      render: (row) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="body2" fontWeight={700} fontFamily="monospace">
            {row.code}
          </Typography>
          {row.isDefault && <Chip label="Default" size="small" color="primary" />}
        </Stack>
      ),
    },
    {
      id: 'name',
      label: 'Warehouse Name',
      sortable: true,
      render: (row) => (
        <Typography variant="body2" fontWeight={600}>
          {row.name}
        </Typography>
      ),
    },
    {
      id: 'address',
      label: 'Address',
      render: (row) => (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            maxWidth: 320,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {row.address || '—'}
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
                <Tooltip title="Edit warehouse">
                  <IconButton size="small" onClick={() => onEdit(row)}>
                    <EditOutlined fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete warehouse">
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
      emptyMessage="No warehouses configured yet. Create a warehouse to start tracking inventory."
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
