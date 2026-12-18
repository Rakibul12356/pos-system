import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createReturn, fetchSales } from '../api/salesApi';
import { toast } from 'react-toastify';
import { t } from '@/config/strings';
import { productKeys } from '@/features/products/hooks/useProducts';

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
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });
}
