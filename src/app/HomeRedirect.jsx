import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store/authStore';
import DashboardPage from '@/features/dashboard/pages/DashboardPage';

/** Cashiers have no dashboard — send them to POS. */
export default function HomeRedirect() {
  const role = useAuthStore((s) => s.user?.role);
  if (role === 'cashier') {
    return <Navigate to="/pos" replace />;
  }
  return <DashboardPage />;
}
