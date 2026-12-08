import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import { useDebounce } from '../hooks/useDebounce';
import { auditService } from '../services/auditService';
import { parseApiError } from '../utils/errorParser';

const ENTITY_TYPES = [
  'ORGANIZATION',
  'MEMBERSHIP',
  'USER',
  'CATEGORY',
  'PRODUCT',
  'SUPPLIER',
  'CUSTOMER',
  'WAREHOUSE',
  'INVENTORY',
  'PURCHASE_ORDER',
  'SALES_ORDER',
];
const ACTIONS = [
  'CREATE',
  'ORG_UPDATE',
  'MEMBER_ADD',
  'MEMBER_UPDATE',
  'MEMBER_REMOVE',
  'PROFILE_UPDATE',
  'PASSWORD_CHANGE',
  'CATEGORY_CREATE',
  'CATEGORY_UPDATE',
  'CATEGORY_DELETE',
  'PRODUCT_CREATE',
  'PRODUCT_UPDATE',
  'PRODUCT_DELETE',
  'SUPPLIER_CREATE',
  'SUPPLIER_UPDATE',
  'SUPPLIER_DELETE',
  'CUSTOMER_CREATE',
  'CUSTOMER_UPDATE',
  'CUSTOMER_DELETE',
  'WAREHOUSE_CREATE',
  'WAREHOUSE_UPDATE',
  'WAREHOUSE_DELETE',
  'STOCK_ADJUST',
  'STOCK_TRANSFER',
  'REORDER_LEVEL_UPDATE',
  'PO_CREATE',
  'PO_UPDATE',
  'PO_ORDERED',
  'PO_RECEIVE',
  'PO_CANCEL',
  'PO_DELETE',
  'SO_CREATE',
  'SO_UPDATE',
  'SO_CONFIRMED',
  'SO_FULFILL',
  'SO_CANCEL',
  'SO_DELETE',
];

export function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        size,
        ...(entityType ? { entityType } : {}),
        ...(action ? { action } : {}),
        ...(searchQuery ? { search: searchQuery } : {}),
      };
      const data = await auditService.listAuditLogs(params);
      setLogs(data.content || []);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load audit logs').message);
    } finally {
      setLoading(false);
    }
  }, [page, size, entityType, action, searchQuery]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    setSearchQuery((prev) => {
      if (prev === trimmed) return prev;
      setPage(0);
      return trimmed;
    });
  }, [debouncedSearch]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    setSearchQuery(searchInput.trim());
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Audit Logs
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Immutable activity trail for organization settings, membership, and security changes.
        </Typography>
      </Box>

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
              placeholder="Search by actor email or summary..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{ flexGrow: 1 }}
            />

            <TextField
              select
              size="small"
              label="Entity Type"
              value={entityType}
              onChange={(e) => {
                setPage(0);
                setEntityType(e.target.value);
              }}
              sx={{ minWidth: 165 }}
            >
              <MenuItem value="">All Entities</MenuItem>
              {ENTITY_TYPES.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label="Action"
              value={action}
              onChange={(e) => {
                setPage(0);
                setAction(e.target.value);
              }}
              sx={{ minWidth: 175 }}
            >
              <MenuItem value="">All Actions</MenuItem>
              {ACTIONS.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </TextField>

            <Button type="submit" variant="outlined" startIcon={<SearchOutlined />}>
              Filter
            </Button>
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}

          {loading ? (
            <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Timestamp</TableCell>
                      <TableCell>Actor</TableCell>
                      <TableCell>Action</TableCell>
                      <TableCell>Entity</TableCell>
                      <TableCell>Summary</TableCell>
                      <TableCell>IP Address</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {logs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                          <Typography variant="body2" color="text.secondary">
                            No audit log events match your current filters.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      logs.map((entry) => (
                        <TableRow key={entry.id} hover>
                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                            <Typography variant="caption" color="text.secondary">
                              {new Date(entry.createdAt).toLocaleString()}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={500}>
                              {entry.actorEmail || 'System'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip label={entry.action} size="small" variant="outlined" color="primary" />
                          </TableCell>
                          <TableCell>
                            <Chip label={entry.entityType} size="small" />
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">{entry.summary}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">
                              {entry.ipAddress || '—'}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={totalElements}
                page={page}
                onPageChange={(_, nextPage) => setPage(nextPage)}
                rowsPerPage={size}
                onRowsPerPageChange={(e) => {
                  setSize(parseInt(e.target.value, 10));
                  setPage(0);
                }}
                rowsPerPageOptions={[10, 20, 50]}
              />
            </>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
