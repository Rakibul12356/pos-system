import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { toast } from 'react-toastify';
import { t } from '@/config/strings';

export const notificationKeys = {
  all: ['notifications'],
  list: (params) => ['notifications', 'list', params],
};

export function useNotifications(params = {}) {
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: async () => (await api.get('/notifications', { params })).data,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => (await api.put(`/notifications/${id}/read`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api.put('/notifications/read-all')).data,
    onSuccess: () => {
      toast.success('All notifications marked as read');
      qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });
}

export function useDeleteNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => (await api.delete(`/notifications/${id}`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });
}

export function useClearReadNotifications() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (clearAll = false) =>
      (await api.delete('/notifications', { params: clearAll ? { all: 'true' } : undefined })).data,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });
}
