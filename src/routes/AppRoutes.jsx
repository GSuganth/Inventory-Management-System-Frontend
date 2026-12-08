import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { AppLayout } from '../components/layout/AppLayout';
import { ROLES } from '../utils/roles';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';

const LoginPage = lazy(() =>
  import('../pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ReportsPage = lazy(() =>
  import('../features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const InventoryPage = lazy(() =>
  import('../features/inventory/InventoryPage').then((m) => ({ default: m.InventoryPage }))
);
const SalesOrdersPage = lazy(() =>
  import('../features/sales/SalesOrdersPage').then((m) => ({ default: m.SalesOrdersPage }))
);
const PurchaseOrdersPage = lazy(() =>
  import('../features/purchases/PurchaseOrdersPage').then((m) => ({
    default: m.PurchaseOrdersPage,
  }))
);
const WarehousesPage = lazy(() =>
  import('../features/warehouses/WarehousesPage').then((m) => ({ default: m.WarehousesPage }))
);
const ProductsPage = lazy(() =>
  import('../features/products/ProductsPage').then((m) => ({ default: m.ProductsPage }))
);
const CategoriesPage = lazy(() =>
  import('../features/categories/CategoriesPage').then((m) => ({ default: m.CategoriesPage }))
);
const SuppliersPage = lazy(() =>
  import('../features/suppliers/SuppliersPage').then((m) => ({ default: m.SuppliersPage }))
);
const CustomersPage = lazy(() =>
  import('../features/customers/CustomersPage').then((m) => ({ default: m.CustomersPage }))
);
const OrganizationSettingsPage = lazy(() =>
  import('../pages/OrganizationSettingsPage').then((m) => ({
    default: m.OrganizationSettingsPage,
  }))
);
const TeamMembersPage = lazy(() =>
  import('../pages/TeamMembersPage').then((m) => ({ default: m.TeamMembersPage }))
);
const AuditLogsPage = lazy(() =>
  import('../pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage }))
);
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);

function RouteFallback() {
  return (
    <Box sx={{ py: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <CircularProgress />
    </Box>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/sales" element={<SalesOrdersPage />} />
            <Route path="/purchases" element={<PurchaseOrdersPage />} />
            <Route path="/warehouses" element={<WarehousesPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/suppliers" element={<SuppliersPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/organization" element={<OrganizationSettingsPage />} />
            <Route
              path="/team"
              element={
                <RoleRoute allowedRoles={[ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER]}>
                  <TeamMembersPage />
                </RoleRoute>
              }
            />
            <Route path="/users" element={<Navigate to="/team" replace />} />
            <Route
              path="/audit-logs"
              element={
                <RoleRoute allowedRoles={[ROLES.OWNER, ROLES.ADMIN]}>
                  <AuditLogsPage />
                </RoleRoute>
              }
            />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
