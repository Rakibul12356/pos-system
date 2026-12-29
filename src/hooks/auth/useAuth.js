import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { loginRequest, logoutRequest } from '@/api/authApi';
import { useAuthStore } from '@/store/authStore';
import { t } from '@/config/strings';

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: loginRequest,
    onSuccess: (data) => {
      setAuth(data.token, data.user);
      toast.success(t.common.success);
      navigate(data.user.role === 'cashier' ? '/pos' : '/', { replace: true });
    },
    onError: () => toast.error(t.auth.invalid),
  });
}

export function useLogout() {
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async () => {
      try {
        await logoutRequest();
      } catch {
        /* ignore offline logout */
      }
    },
    onSettled: () => {
      logout();
      navigate('/login', { replace: true });
    },
  });
}
