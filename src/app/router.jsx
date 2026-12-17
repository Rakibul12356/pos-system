import { lazy, Suspense } from 'react';
import {
  Route,
  createBrowserRouter,
  createRoutesFromElements,
} from 'react-router';
import { ProtectedRoute, PublicOnlyRoute, RoleGuard } from './guards';
import { RouteError } from './ErrorBoundary';
import { PageSkeleton } from '@/components/ui/Skeleton';
import AppLayout from '@/layouts/AppLayout';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const HomeRedirect = lazy(() => import('./HomeRedirect'));
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage'));
const PosPage = lazy(() => import('@/features/pos/pages/PosPage'));
const ProductsPage = lazy(() => import('@/features/products/pages/ProductsPage'));
const InventoryPage = lazy(() => import('@/features/inventory/pages/InventoryPage'));
const CustomersPage = lazy(() => import('@/features/customers/pages/CustomersPage'));
const CustomerDetailPage = lazy(() => import('@/features/customers/pages/CustomerDetailPage'));
const SuppliersPage = lazy(() => import('@/features/customers/pages/SuppliersPage'));
const SalesPage = lazy(() => import('@/features/sales/pages/SalesPage'));
const AccountingPage = lazy(() => import('@/features/accounting/pages/AccountingPage'));
const ReportsPage = lazy(() => import('@/features/reports/pages/ReportsPage'));
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage'));
const NotFoundPage = lazy(() => import('./NotFoundPage'));

function L({ children }) {
  return <Suspense fallback={<PageSkeleton />}>{children}</Suspense>;
}

export const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route element={<PublicOnlyRoute />} errorElement={<RouteError />}>
        <Route
          path="/login"
          element={
            <L>
              <LoginPage />
            </L>
          }
        />
      </Route>

      <Route element={<ProtectedRoute />} errorElement={<RouteError />}>
        <Route element={<AppLayout />}>
          <Route
            index
            element={
              <L>
                <HomeRedirect />
              </L>
            }
          />
          <Route element={<RoleGuard permission="dashboard" />}>
            <Route
              path="dashboard"
              element={
                <L>
                  <DashboardPage />
                </L>
              }
            />
          </Route>
          <Route element={<RoleGuard permission="pos" />}>
            <Route
              path="pos"
              element={
                <L>
                  <PosPage />
                </L>
              }
            />
          </Route>
          <Route element={<RoleGuard permission="products" />}>
            <Route
              path="products"
              element={
                <L>
                  <ProductsPage />
                </L>
              }
            />
          </Route>
          <Route element={<RoleGuard permission="inventory" />}>
            <Route
              path="inventory"
              element={
                <L>
                  <InventoryPage />
                </L>
              }
            />
          </Route>
          <Route element={<RoleGuard permission="customers" />}>
            <Route
              path="customers"
              element={
                <L>
                  <CustomersPage />
                </L>
              }
            />
            <Route
              path="customers/:id"
              element={
                <L>
                  <CustomerDetailPage />
                </L>
              }
            />
          </Route>
          <Route element={<RoleGuard permission="suppliers" />}>
            <Route
              path="suppliers"
              element={
                <L>
                  <SuppliersPage />
                </L>
              }
            />
          </Route>
          <Route element={<RoleGuard permission="sales" />}>
            <Route
              path="sales"
              element={
                <L>
                  <SalesPage />
                </L>
              }
            />
          </Route>
          <Route element={<RoleGuard permission="accounting" />}>
            <Route
              path="accounting"
              element={
                <L>
                  <AccountingPage />
                </L>
              }
            />
          </Route>
          <Route element={<RoleGuard permission="reports" />}>
            <Route
              path="reports"
              element={
                <L>
                  <ReportsPage />
                </L>
              }
            />
          </Route>
          <Route element={<RoleGuard permission="settings" />}>
            <Route
              path="settings"
              element={
                <L>
                  <SettingsPage />
                </L>
              }
            />
          </Route>
        </Route>
      </Route>

      <Route
        path="*"
        element={
          <L>
            <NotFoundPage />
          </L>
        }
      />
    </>,
  ),
);
