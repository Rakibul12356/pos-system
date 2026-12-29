import { lazy, Suspense } from 'react';
import {
  Route,
  createBrowserRouter,
  createRoutesFromElements,
} from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute, RoleGuard } from './guards';
import { RouteError } from './ErrorBoundary';
import { PageSkeleton } from '@/components/ui/Skeleton';
import AppLayout from '@/layouts/AppLayout';

const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const HomeRedirect = lazy(() => import('./HomeRedirect'));
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));
const PosPage = lazy(() => import('@/pages/pos/PosPage'));
const InventoryPage = lazy(() => import('@/pages/inventory/InventoryPage'));
const CustomersPage = lazy(() => import('@/pages/customers/CustomersPage'));
const CustomerDetailPage = lazy(() => import('@/pages/customers/CustomerDetailPage'));
const SuppliersPage = lazy(() => import('@/pages/customers/SuppliersPage'));
const SupplierDetailPage = lazy(() => import('@/pages/customers/SupplierDetailPage'));
const SalesPage = lazy(() => import('@/pages/sales/SalesPage'));
const AccountingPage = lazy(() => import('@/pages/accounting/AccountingPage'));
const MonthlyExpenseDetailPage = lazy(() => import('@/pages/accounting/MonthlyExpenseDetailPage'));
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage'));
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage'));
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage'));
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
            <Route
              path="suppliers/:id"
              element={
                <L>
                  <SupplierDetailPage />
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
            <Route
              path="accounting/monthly/:id"
              element={
                <L>
                  <MonthlyExpenseDetailPage />
                </L>
              }
            />
            <Route
              path="expenses"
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
          <Route element={<RoleGuard permission="notifications" />}>
            <Route
              path="notifications"
              element={
                <L>
                  <NotificationsPage />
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
