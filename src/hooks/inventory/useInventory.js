import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { toast } from 'react-toastify';
import { t } from '@/config/strings';
import { productKeys } from '@/hooks/products/useProducts';

export const inventoryKeys = {
  all: ['inventory'],
  movements: (params) => ['inventory', 'movements', params],
  purchases: ['inventory', 'purchases'],
};

/** List stock movements. */
async function fetchMovements(params) {
  const { data } = await api.get('/inventory/movements', { params });
  return data;
}

/** List purchases. */
async function fetchPurchases() {
  const { data } = await api.get('/purchases');
  return data;
}

/**
 * Submit purchase / stock-in.
 * @param {object} payload
 */
async function createPurchase(payload) {
  const { data } = await api.post('/purchases', payload);
  return data;
}

export function useMovements(params) {
  return useQuery({
    queryKey: inventoryKeys.movements(params),
    queryFn: () => fetchMovements(params),
  });
}

export function usePurchases() {
  return useQuery({
    queryKey: inventoryKeys.purchases,
    queryFn: fetchPurchases,
  });
}

export function useCreatePurchase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createPurchase,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: inventoryKeys.all });
      qc.invalidateQueries({ queryKey: productKeys.all });
      qc.invalidateQueries({ queryKey: ['suppliers'] });
      qc.invalidateQueries({ queryKey: ['cashbook'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: dashboardKeysSafe() });
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });
}

function dashboardKeysSafe() {
  return ['dashboard'];
}
