import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { hasPermission } from '@/config/permissions';
import { t } from '@/config/strings';

export function ProtectedRoute() {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  if (token) {
    return <Navigate to={user?.role === 'cashier' ? '/pos' : '/'} replace />;
  }
  return <Outlet />;
}

export function RoleGuard({ permission }) {
  const user = useAuthStore((s) => s.user);
  if (!hasPermission(user?.role, permission)) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="font-medium">{t.common.noAccess}</p>
      </div>
    );
  }
  return <Outlet />;
}
