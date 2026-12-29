import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createReturn, fetchSales } from '@/api/salesApi';
import { toast } from 'react-toastify';
import { t } from '@/config/strings';
import { productKeys } from '@/hooks/products/useProducts';

export const salesKeys = {
  all: ['sales'],
  list: (filters) => ['sales', 'list', filters],
};

export function useSales(filters) {
  return useQuery({
    queryKey: salesKeys.list(filters),
    queryFn: () => fetchSales(filters),
  });
}

export function useCreateReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => createReturn(id, payload),
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: salesKeys.all });
      qc.invalidateQueries({ queryKey: productKeys.all });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['customers'] });
      qc.invalidateQueries({ queryKey: ['cashbook'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });
}
