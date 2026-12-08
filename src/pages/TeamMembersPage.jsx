import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditOutlined from '@mui/icons-material/EditOutlined';
import PersonAddOutlined from '@mui/icons-material/PersonAddOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import { AddMemberDialog } from '../features/users/AddMemberDialog';
import { EditMemberDialog } from '../features/users/EditMemberDialog';
import { RolesMatrixTab } from '../features/users/RolesMatrixTab';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { userService } from '../services/userService';
import { parseApiError } from '../utils/errorParser';
import {
  hasAnyRole,
  MEMBERSHIP_STATUS_OPTIONS,
  ROLE_COLORS,
  ROLE_OPTIONS,
  ROLES,
  STATUS_COLORS,
} from '../utils/roles';

export function TeamMembersPage() {
  const { user, activeOrganization } = useAuth();
  const toast = useToast();

  const currentRole = activeOrganization?.role;
  const canManageMembers = hasAnyRole(currentRole, [ROLES.OWNER, ROLES.ADMIN]);

  const [tab, setTab] = useState(0);
  const [members, setMembers] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [removingMember, setRemovingMember] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        size,
        ...(searchQuery ? { search: searchQuery } : {}),
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      };
      const data = await userService.listMembers(params);
      setMembers(data.content || []);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load team members').message);
    } finally {
      setLoading(false);
    }
  }, [page, size, searchQuery, roleFilter, statusFilter]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    setSearchQuery((prev) => {
      if (prev === trimmed) return prev;
      setPage(0);
      return trimmed;
    });
  }, [debouncedSearch]);

  useEffect(() => {
    if (tab === 0) {
      loadMembers();
    }
  }, [tab, loadMembers]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    setSearchQuery(searchInput.trim());
  };

  const handleConfirmRemove = async () => {
    if (!removingMember) return;
    setRemoving(true);
    try {
      await userService.removeMember(removingMember.membershipId);
      toast.success(`Removed ${removingMember.fullName} from organization`);
      setRemovingMember(null);
      loadMembers();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to remove member').message);
    } finally {
      setRemoving(false);
    }
  };

  const canModifyTarget = (member) => {
    if (!canManageMembers) return false;
    if (member.userId === user?.id) return false;
    if (member.role === ROLES.OWNER && currentRole !== ROLES.OWNER) return false;
    return true;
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
            Team & Roles
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage organization memberships, role assignments, and access levels.
          </Typography>
        </Box>

        {canManageMembers && tab === 0 && (
          <Button
            variant="contained"
            startIcon={<PersonAddOutlined />}
            onClick={() => setAddOpen(true)}
          >
            Add Member
          </Button>
        )}
      </Stack>

      <Paper elevation={0} variant="outlined">
        <Tabs
          value={tab}
          onChange={(_, next) => setTab(next)}
          sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
        >
          <Tab label="Team Members" />
          <Tab label="Roles & Permissions" />
        </Tabs>

        {tab === 0 ? (
          <Box sx={{ p: 2.5 }}>
            <Stack spacing={2.5}>
              <Stack
                component="form"
                onSubmit={handleSearchSubmit}
                direction={{ xs: 'column', md: 'row' }}
                spacing={1.5}
              >
                <TextField
                  size="small"
                  placeholder="Search by name or email..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  sx={{ flexGrow: 1 }}
                />

                <TextField
                  select
                  size="small"
                  label="Role"
                  value={roleFilter}
                  onChange={(e) => {
                    setPage(0);
                    setRoleFilter(e.target.value);
                  }}
                  sx={{ minWidth: 150 }}
                >
                  <MenuItem value="">All Roles</MenuItem>
                  {ROLE_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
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
                  sx={{ minWidth: 150 }}
                >
                  <MenuItem value="">All Statuses</MenuItem>
                  {MEMBERSHIP_STATUS_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </TextField>

                <Button type="submit" variant="outlined" startIcon={<SearchOutlined />}>
                  Search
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
                          <TableCell>Member</TableCell>
                          <TableCell>Role</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Last Login</TableCell>
                          <TableCell>Joined</TableCell>
                          {canManageMembers && <TableCell align="right">Actions</TableCell>}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {members.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={canManageMembers ? 6 : 5} align="center" sx={{ py: 4 }}>
                              <Typography variant="body2" color="text.secondary">
                                No team members match the current filters.
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ) : (
                          members.map((member) => {
                            const isSelf = member.userId === user?.id;
                            const editable = canModifyTarget(member);
                            return (
                              <TableRow key={member.membershipId} hover>
                                <TableCell>
                                  <Stack direction="row" spacing={1} alignItems="center">
                                    <Box>
                                      <Typography variant="body2" fontWeight={600}>
                                        {member.fullName}{' '}
                                        {isSelf && (
                                          <Chip label="You" size="small" variant="outlined" sx={{ ml: 0.5 }} />
                                        )}
                                      </Typography>
                                      <Typography variant="caption" color="text.secondary">
                                        {member.email}
                                      </Typography>
                                    </Box>
                                  </Stack>
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    label={member.role}
                                    size="small"
                                    color={ROLE_COLORS[member.role] || 'default'}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    label={member.status}
                                    size="small"
                                    color={STATUS_COLORS[member.status] || 'default'}
                                    variant="outlined"
                                  />
                                </TableCell>
                                <TableCell>
                                  <Typography variant="caption" color="text.secondary">
                                    {member.lastLoginAt
                                      ? new Date(member.lastLoginAt).toLocaleString()
                                      : 'Never'}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Typography variant="caption" color="text.secondary">
                                    {new Date(member.joinedAt).toLocaleDateString()}
                                  </Typography>
                                </TableCell>
                                {canManageMembers && (
                                  <TableCell align="right">
                                    <Tooltip
                                      title={
                                        editable
                                          ? 'Edit role or status'
                                          : isSelf
                                            ? 'You cannot edit your own membership'
                                            : 'Only an Owner can manage another Owner'
                                      }
                                    >
                                      <span>
                                        <IconButton
                                          size="small"
                                          disabled={!editable}
                                          onClick={() => setEditingMember(member)}
                                        >
                                          <EditOutlined fontSize="small" />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                    <Tooltip
                                      title={
                                        editable
                                          ? 'Remove from organization'
                                          : isSelf
                                            ? 'You cannot remove yourself'
                                            : 'Only an Owner can remove another Owner'
                                      }
                                    >
                                      <span>
                                        <IconButton
                                          size="small"
                                          color="error"
                                          disabled={!editable}
                                          onClick={() => setRemovingMember(member)}
                                        >
                                          <DeleteOutline fontSize="small" />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                  </TableCell>
                                )}
                              </TableRow>
                            );
                          })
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
          </Box>
        ) : (
          <Box sx={{ p: 2.5 }}>
            <RolesMatrixTab currentRole={currentRole} />
          </Box>
        )}
      </Paper>

      <AddMemberDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        actorRole={currentRole}
        onAdded={loadMembers}
      />

      <EditMemberDialog
        member={editingMember}
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        actorRole={currentRole}
        onUpdated={loadMembers}
      />

      <Dialog open={Boolean(removingMember)} onClose={() => setRemovingMember(null)}>
        <DialogTitle fontWeight={700}>Remove Team Member</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to remove <strong>{removingMember?.fullName}</strong> (
            {removingMember?.email}) from {activeOrganization?.name}? They will immediately lose
            access to this workspace.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setRemovingMember(null)} color="inherit" disabled={removing}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmRemove}
            color="error"
            variant="contained"
            disabled={removing}
          >
            {removing ? 'Removing...' : 'Remove Member'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
