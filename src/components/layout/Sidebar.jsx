import { Link as RouterLink, useLocation } from 'react-router-dom';
import {
  Box,
  Chip,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined';
import AssessmentOutlined from '@mui/icons-material/AssessmentOutlined';
import BusinessOutlined from '@mui/icons-material/BusinessOutlined';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import GroupOutlined from '@mui/icons-material/GroupOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import InventoryOutlined from '@mui/icons-material/InventoryOutlined';
import LocalShippingOutlined from '@mui/icons-material/LocalShippingOutlined';
import PointOfSaleOutlined from '@mui/icons-material/PointOfSaleOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import ShoppingBagOutlined from '@mui/icons-material/ShoppingBagOutlined';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import WarehouseOutlined from '@mui/icons-material/WarehouseOutlined';
import { useAuth } from '../../hooks/useAuth';
import { hasAnyRole, ROLES } from '../../utils/roles';

export const DRAWER_WIDTH = 260;

const NAV_ITEMS = [
  {
    label: 'Overview',
    path: '/dashboard',
    icon: <DashboardOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Reports',
    path: '/reports',
    icon: <AssessmentOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Inventory',
    path: '/inventory',
    icon: <InventoryOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Sales Orders',
    path: '/sales',
    icon: <PointOfSaleOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Purchase Orders',
    path: '/purchases',
    icon: <ReceiptLongOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Warehouses',
    path: '/warehouses',
    icon: <WarehouseOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Products',
    path: '/products',
    icon: <ShoppingBagOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Categories',
    path: '/categories',
    icon: <CategoryOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Suppliers',
    path: '/suppliers',
    icon: <LocalShippingOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Customers',
    path: '/customers',
    icon: <StorefrontOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Organization',
    path: '/organization',
    icon: <BusinessOutlined fontSize="small" />,
    allowedRoles: null,
  },
  {
    label: 'Team & Roles',
    path: '/team',
    icon: <GroupOutlined fontSize="small" />,
    allowedRoles: [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER],
  },
  {
    label: 'Audit Logs',
    path: '/audit-logs',
    icon: <HistoryOutlined fontSize="small" />,
    allowedRoles: [ROLES.OWNER, ROLES.ADMIN],
  },
  {
    label: 'My Profile',
    path: '/profile',
    icon: <AccountCircleOutlined fontSize="small" />,
    allowedRoles: null,
  },
];

function SidebarContent({ onNavigate }) {
  const location = useLocation();
  const { activeOrganization } = useAuth();
  const role = activeOrganization?.role;

  const visibleItems = NAV_ITEMS.filter((item) => hasAnyRole(role, item.allowedRoles));

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ px: 2.5 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Inventory2Outlined fontSize="small" />
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
              StockFlow
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Inventory SaaS
            </Typography>
          </Box>
        </Stack>
      </Toolbar>

      <Divider />

      <Box sx={{ px: 2, py: 1.5 }}>
        <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ px: 1 }}>
          WORKSPACE
        </Typography>
        <List sx={{ mt: 0.5 }} disablePadding>
          {visibleItems.map((item) => {
            const selected =
              location.pathname === item.path ||
              (item.path === '/team' && location.pathname === '/users');
            return (
              <ListItemButton
                key={item.path}
                component={RouterLink}
                to={item.path}
                selected={selected}
                onClick={onNavigate}
                sx={{
                  borderRadius: 2,
                  mb: 0.5,
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    '& .MuiListItemIcon-root': {
                      color: 'primary.contrastText',
                    },
                    '&:hover': {
                      bgcolor: 'primary.dark',
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ variant: 'body2', fontWeight: selected ? 600 : 500 }}
                />
              </ListItemButton>
            );
          })}
        </List>
      </Box>

      <Box sx={{ mt: 'auto', p: 2 }}>
        <Divider sx={{ mb: 1.5 }} />
        <Stack spacing={0.5}>
          <Typography variant="caption" color="text.secondary">
            Active Role
          </Typography>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="body2" fontWeight={600} noWrap>
              {activeOrganization?.name || 'Workspace'}
            </Typography>
            <Chip label={role || 'N/A'} size="small" color="primary" variant="outlined" />
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}

export function Sidebar({ mobileOpen, onClose }) {
  return (
    <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
        }}
      >
        <SidebarContent onNavigate={onClose} />
      </Drawer>

      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: DRAWER_WIDTH,
            borderRightColor: 'divider',
          },
        }}
      >
        <SidebarContent />
      </Drawer>
    </Box>
  );
}
