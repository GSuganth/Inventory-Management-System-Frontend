import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Select,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined';
import AddBusinessOutlined from '@mui/icons-material/AddBusinessOutlined';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';
import { ROLE_COLORS } from '../../utils/roles';
import { DRAWER_WIDTH } from './Sidebar';

export function Topbar({ onMenuToggle, onOpenCreateOrg }) {
  const { user, activeOrganization, organizations, switchOrganization, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [switchingOrg, setSwitchingOrg] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);

  const handleOrgChange = async (event) => {
    const targetOrgId = event.target.value;
    if (!targetOrgId || targetOrgId === activeOrganization?.organizationId) {
      return;
    }
    setSwitchingOrg(true);
    try {
      const response = await switchOrganization(targetOrgId);
      toast.success(`Switched to ${response.activeOrganization.name}`);
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to switch organization');
      toast.error(parsed.message);
    } finally {
      setSwitchingOrg(false);
    }
  };

  const handleLogout = async () => {
    setAnchorEl(null);
    await logout();
    toast.info('Signed out');
    navigate('/login', { replace: true });
  };

  const initials = (user?.fullName || user?.email || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <AppBar
      position="fixed"
      color="inherit"
      elevation={0}
      sx={{
        width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
        ml: { md: `${DRAWER_WIDTH}px` },
        borderBottom: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', gap: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <IconButton
            color="inherit"
            edge="start"
            onClick={onMenuToggle}
            sx={{ display: { md: 'none' } }}
            aria-label="open navigation menu"
          >
            <MenuIcon />
          </IconButton>

          <Select
            size="small"
            value={activeOrganization?.organizationId || ''}
            onChange={handleOrgChange}
            disabled={switchingOrg || organizations.length === 0}
            sx={{ minWidth: { xs: 160, sm: 220 }, bgcolor: 'background.default' }}
          >
            {organizations.map((org) => (
              <MenuItem key={org.organizationId} value={org.organizationId}>
                <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" width="100%">
                  <Typography variant="body2" fontWeight={600} noWrap>
                    {org.name}
                  </Typography>
                  <Chip label={org.role} size="small" variant="outlined" />
                </Stack>
              </MenuItem>
            ))}
          </Select>

          <Tooltip title="Create a new organization">
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddBusinessOutlined />}
              onClick={onOpenCreateOrg}
              sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
            >
              New Org
            </Button>
          </Tooltip>
        </Stack>

        <Stack direction="row" spacing={1.5} alignItems="center">
          {activeOrganization?.role && (
            <Chip
              label={activeOrganization.role}
              size="small"
              color={ROLE_COLORS[activeOrganization.role] || 'default'}
              sx={{ display: { xs: 'none', sm: 'inline-flex' }, fontWeight: 600 }}
            />
          )}

          <IconButton
            onClick={(e) => setAnchorEl(e.currentTarget)}
            size="small"
            aria-label="user account menu"
          >
            <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 14, fontWeight: 700 }}>
              {initials}
            </Avatar>
          </IconButton>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            slotProps={{ paper: { sx: { minWidth: 220, mt: 1 } } }}
          >
            <Box sx={{ px: 2, py: 1.2 }}>
              <Typography variant="subtitle2" fontWeight={700} noWrap>
                {user?.fullName}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {user?.email}
              </Typography>
            </Box>
            <Divider />
            <MenuItem
              onClick={() => {
                setAnchorEl(null);
                navigate('/profile');
              }}
            >
              <ListItemIcon>
                <AccountCircleOutlined fontSize="small" />
              </ListItemIcon>
              My Profile
            </MenuItem>
            <MenuItem
              onClick={() => {
                setAnchorEl(null);
                onOpenCreateOrg();
              }}
              sx={{ display: { sm: 'none' } }}
            >
              <ListItemIcon>
                <AddBusinessOutlined fontSize="small" />
              </ListItemIcon>
              New Organization
            </MenuItem>
            <Divider />
            <MenuItem onClick={handleLogout}>
              <ListItemIcon>
                <LogoutOutlined fontSize="small" />
              </ListItemIcon>
              Sign Out
            </MenuItem>
          </Menu>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
