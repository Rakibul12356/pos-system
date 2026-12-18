import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCustomer,
  createSupplier,
  fetchCustomer,
  fetchCustomers,
  fetchSuppliers,
  paySupplier,
  receiveCustomerPayment,
} from '@/features/customers/api/customersApi';
import { toast } from 'react-toastify';
import { t } from '@/config/strings';

export const customerKeys = {
  all: ['customers'],
  list: (q) => ['customers', 'list', q],
  detail: (id) => ['customers', 'detail', id],
};

export const supplierKeys = {
  all: ['suppliers'],
  list: (q) => ['suppliers', 'list', q],
};

export function useCustomers(q) {
  return useQuery({
    queryKey: customerKeys.list(q),
    queryFn: () => fetchCustomers({ q }),
  });
}

export function useCustomer(id) {
  return useQuery({
    queryKey: customerKeys.detail(id),
    queryFn: () => fetchCustomer(id),
    enabled: !!id,
  });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCustomer,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: customerKeys.all });
    },
  });
}

export function useReceivePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => receiveCustomerPayment(id, payload),
    onSuccess: (_d, vars) => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: customerKeys.all });
      qc.invalidateQueries({ queryKey: customerKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useSuppliers(q) {
  return useQuery({
    queryKey: supplierKeys.list(q),
    queryFn: () => fetchSuppliers({ q }),
  });
}

export function useCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createSupplier,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: supplierKeys.all });
    },
  });
}

export function usePaySupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => paySupplier(id, payload),
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: supplierKeys.all });
    },
  });
}
