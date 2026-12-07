import { Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditOutlined from '@mui/icons-material/EditOutlined';
import { DataTable } from '../../components/common/DataTable';

export function SuppliersTable({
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
      label: 'Supplier',
      sortable: true,
      render: (row) => (
        <div>
          <Typography variant="body2" fontWeight={600}>
            {row.name}
          </Typography>
          {row.address && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: 'block',
                maxWidth: 260,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {row.address}
            </Typography>
          )}
        </div>
      ),
    },
    {
      id: 'contactName',
      label: 'Contact Person',
      sortable: true,
      render: (row) => (
        <Typography variant="body2">{row.contactName || '—'}</Typography>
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
      id: 'taxId',
      label: 'Tax ID',
      render: (row) => (
        <Typography variant="body2" fontFamily={row.taxId ? 'monospace' : 'inherit'}>
          {row.taxId || '—'}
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
                <Tooltip title="Edit supplier">
                  <IconButton size="small" onClick={() => onEdit(row)}>
                    <EditOutlined fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete supplier">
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
      emptyMessage="No suppliers found. Add a supplier to manage purchasing."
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
