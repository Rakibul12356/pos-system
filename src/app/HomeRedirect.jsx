import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import DashboardPage from '@/pages/dashboard/DashboardPage';

/** Cashiers have no dashboard — send them to POS. */
export default function HomeRedirect() {
  const role = useAuthStore((s) => s.user?.role);
  if (role === 'cashier') {
    return <Navigate to="/pos" replace />;
  }
  return <DashboardPage />;
}
