import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid2,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import AddBusinessOutlined from '@mui/icons-material/AddBusinessOutlined';
import SwapHorizOutlined from '@mui/icons-material/SwapHorizOutlined';
import { CreateOrganizationDialog } from '../features/organization/CreateOrganizationDialog';
import { OrganizationSettingsForm } from '../features/organization/OrganizationSettingsForm';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { organizationService } from '../services/organizationService';
import { parseApiError } from '../utils/errorParser';
import { hasAnyRole, ROLE_COLORS, ROLES } from '../utils/roles';

export function OrganizationSettingsPage() {
  const { activeOrganization, switchOrganization, refreshProfile } = useAuth();
  const toast = useToast();

  const [currentOrg, setCurrentOrg] = useState(null);
  const [allOrgs, setAllOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const canEdit = hasAnyRole(activeOrganization?.role, [ROLES.OWNER, ROLES.ADMIN]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [current, list] = await Promise.all([
        organizationService.getCurrentOrganization(),
        organizationService.listOrganizations(),
      ]);
      setCurrentOrg(current);
      setAllOrgs(list);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load organization details').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (values) => {
    try {
      const updated = await organizationService.updateCurrentOrganization(values);
      setCurrentOrg(updated);
      await refreshProfile();
      await loadData();
      toast.success('Organization settings updated');
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to update organization settings');
      throw new Error(parsed.message);
    }
  };

  const handleSwitch = async (orgId) => {
    try {
      const res = await switchOrganization(orgId);
      toast.success(`Switched to ${res.activeOrganization.name}`);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to switch organization').message);
    }
  };

  if (loading) {
    return (
      <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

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
            Organization Settings
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Configure your active workspace preferences or switch between organizations.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddBusinessOutlined />}
          onClick={() => setCreateOpen(true)}
        >
          New Organization
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Grid2 container spacing={3}>
        <Grid2 size={{ xs: 12, md: 7 }}>
          <Paper elevation={0} variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
              Active Workspace Configuration
            </Typography>
            <OrganizationSettingsForm
              organization={currentOrg}
              canEdit={canEdit}
              onSave={handleSave}
            />
          </Paper>
        </Grid2>

        <Grid2 size={{ xs: 12, md: 5 }}>
          <Paper elevation={0} variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5 }}>
              Your Organizations ({allOrgs.length})
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Every organization maintains isolated inventory, team roles, and audit logs.
            </Typography>

            <Stack spacing={1.5} divider={<Divider flexItem />}>
              {allOrgs.map((org) => {
                const isActive = org.id === activeOrganization?.organizationId;
                return (
                  <Stack
                    key={org.id}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    gap={1.5}
                    sx={{ py: 0.5 }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="subtitle2" fontWeight={700} noWrap>
                          {org.name}
                        </Typography>
                        {isActive && <Chip label="Active" size="small" color="success" />}
                      </Stack>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {org.slug} · {org.baseCurrency} · {org.timezone}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip
                        label={org.myRole}
                        size="small"
                        color={ROLE_COLORS[org.myRole] || 'default'}
                        variant="outlined"
                      />
                      {!isActive && (
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<SwapHorizOutlined />}
                          onClick={() => handleSwitch(org.id)}
                        >
                          Switch
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                );
              })}
            </Stack>
          </Paper>
        </Grid2>
      </Grid2>

      <CreateOrganizationDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={loadData}
      />
    </Stack>
  );
}
