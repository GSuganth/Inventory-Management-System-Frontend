import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Divider,
  Grid2,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined';
import BusinessOutlined from '@mui/icons-material/BusinessOutlined';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import GroupOutlined from '@mui/icons-material/GroupOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import InventoryOutlined from '@mui/icons-material/InventoryOutlined';
import LocalShippingOutlined from '@mui/icons-material/LocalShippingOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import ShoppingBagOutlined from '@mui/icons-material/ShoppingBagOutlined';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import WarehouseOutlined from '@mui/icons-material/WarehouseOutlined';
import { useAuth } from '../hooks/useAuth';
import { hasAnyRole, ROLE_COLORS, ROLES } from '../utils/roles';

export function DashboardPage() {
  const { user, activeOrganization, organizations } = useAuth();
  const role = activeOrganization?.role;

  const quickCards = [
    {
      title: 'Purchase Orders',
      description: 'Procure stock from suppliers, submit orders, and receive shipments into warehouses.',
      to: '/purchases',
      buttonLabel: 'Open Purchases',
      icon: <ReceiptLongOutlined color="primary" />,
      allowedRoles: null,
    },
    {
      title: 'Inventory & Stock',
      description: 'Inspect stock levels per warehouse, adjust quantities, transfer stock, and review movements.',
      to: '/inventory',
      buttonLabel: 'Open Inventory',
      icon: <InventoryOutlined color="primary" />,
      allowedRoles: null,
    },
    {
      title: 'Warehouses',
      description: 'Configure multi-warehouse locations, warehouse codes, and default fulfillment hubs.',
      to: '/warehouses',
      buttonLabel: 'Open Warehouses',
      icon: <WarehouseOutlined color="primary" />,
      allowedRoles: null,
    },
    {
      title: 'Products Catalog',
      description: 'Manage SKUs, barcodes, cost and selling prices, units, and reorder thresholds.',
      to: '/products',
      buttonLabel: 'Open Products',
      icon: <ShoppingBagOutlined color="primary" />,
      allowedRoles: null,
    },
    {
      title: 'Product Categories',
      description: 'Organize products into parent and child categories for fast catalog filtering.',
      to: '/categories',
      buttonLabel: 'Open Categories',
      icon: <CategoryOutlined color="primary" />,
      allowedRoles: null,
    },
    {
      title: 'Suppliers Directory',
      description: 'Maintain vendor contacts, tax IDs, and procurement details.',
      to: '/suppliers',
      buttonLabel: 'Open Suppliers',
      icon: <LocalShippingOutlined color="primary" />,
      allowedRoles: null,
    },
    {
      title: 'Customers Directory',
      description: 'Maintain client contact details, billing addresses, and shipping addresses.',
      to: '/customers',
      buttonLabel: 'Open Customers',
      icon: <StorefrontOutlined color="primary" />,
      allowedRoles: null,
    },
    {
      title: 'Organization Settings',
      description: 'View workspace details, currency, timezone, and switch or create organizations.',
      to: '/organization',
      buttonLabel: 'Open Organization',
      icon: <BusinessOutlined color="primary" />,
      allowedRoles: null,
    },
    {
      title: 'Team & Roles',
      description: 'Manage team members, assign RBAC roles, and inspect role permissions.',
      to: '/team',
      buttonLabel: 'Manage Team',
      icon: <GroupOutlined color="primary" />,
      allowedRoles: [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER],
    },
    {
      title: 'Audit Logs',
      description: 'Inspect immutable security and administrative events across your workspace.',
      to: '/audit-logs',
      buttonLabel: 'View Audit Trail',
      icon: <HistoryOutlined color="primary" />,
      allowedRoles: [ROLES.OWNER, ROLES.ADMIN],
    },
    {
      title: 'My Profile',
      description: 'Update your display name, contact phone, and account password.',
      to: '/profile',
      buttonLabel: 'Edit Profile',
      icon: <AccountCircleOutlined color="primary" />,
      allowedRoles: null,
    },
  ].filter((card) => hasAnyRole(role, card.allowedRoles));

  return (
    <Stack spacing={3}>
      <Paper elevation={0} variant="outlined" sx={{ p: 3.5 }}>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            gap={2}
          >
            <Box>
              <Typography variant="h5" fontWeight={700}>
                Welcome back, {user?.fullName}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Signed in as {user?.email}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip
                label={activeOrganization?.name || 'No Workspace'}
                color="primary"
                variant="filled"
              />
              <Chip
                label={`Role: ${role || 'N/A'}`}
                color={ROLE_COLORS[role] || 'default'}
                variant="outlined"
              />
            </Stack>
          </Stack>

          <Divider />

          <Grid2 container spacing={2}>
            <Grid2 size={{ xs: 6, sm: 3 }}>
              <Typography variant="caption" color="text.secondary">
                Workspace Slug
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {activeOrganization?.slug || '—'}
              </Typography>
            </Grid2>
            <Grid2 size={{ xs: 6, sm: 3 }}>
              <Typography variant="caption" color="text.secondary">
                Base Currency
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {activeOrganization?.baseCurrency || 'USD'}
              </Typography>
            </Grid2>
            <Grid2 size={{ xs: 6, sm: 3 }}>
              <Typography variant="caption" color="text.secondary">
                Timezone
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {activeOrganization?.timezone || 'UTC'}
              </Typography>
            </Grid2>
            <Grid2 size={{ xs: 6, sm: 3 }}>
              <Typography variant="caption" color="text.secondary">
                Your Workspaces
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {organizations.length}
              </Typography>
            </Grid2>
          </Grid2>
        </Stack>
      </Paper>

      <Box>
        <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
          Workspace Administration
        </Typography>
        <Grid2 container spacing={2.5}>
          {quickCards.map((card) => (
            <Grid2 key={card.to} size={{ xs: 12, sm: 6 }}>
              <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                    {card.icon}
                    <Typography variant="subtitle1" fontWeight={700}>
                      {card.title}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {card.description}
                  </Typography>
                </CardContent>
                <CardActions sx={{ px: 2, pb: 2 }}>
                  <Button component={RouterLink} to={card.to} size="small" variant="outlined">
                    {card.buttonLabel}
                  </Button>
                </CardActions>
              </Card>
            </Grid2>
          ))}
        </Grid2>
      </Box>
    </Stack>
  );
}
