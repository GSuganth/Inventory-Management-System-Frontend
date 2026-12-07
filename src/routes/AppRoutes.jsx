import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { CategoriesPage } from '../features/categories/CategoriesPage';
import { CustomersPage } from '../features/customers/CustomersPage';
import { InventoryPage } from '../features/inventory/InventoryPage';
import { ProductsPage } from '../features/products/ProductsPage';
import { PurchaseOrdersPage } from '../features/purchases/PurchaseOrdersPage';
import { SuppliersPage } from '../features/suppliers/SuppliersPage';
import { WarehousesPage } from '../features/warehouses/WarehousesPage';
import { AuditLogsPage } from '../pages/AuditLogsPage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { OrganizationSettingsPage } from '../pages/OrganizationSettingsPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RegisterPage } from '../pages/RegisterPage';
import { TeamMembersPage } from '../pages/TeamMembersPage';
import { ROLES } from '../utils/roles';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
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
          <Route
            path="/users"
            element={<Navigate to="/team" replace />}
          />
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
  );
}
