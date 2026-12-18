import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createProduct,
  fetchCategories,
  fetchProductByBarcode,
  fetchProducts,
  updateProduct,
} from '@/features/products/api/productsApi';
import { toast } from 'react-toastify';
import { t } from '@/config/strings';

export const productKeys = {
  all: ['products'],
  list: (filters) => ['products', 'list', filters],
  detail: (id) => ['products', 'detail', id],
  barcode: (code) => ['products', 'barcode', code],
  categories: ['products', 'categories'],
};

export function useProducts(filters) {
  return useQuery({
    queryKey: productKeys.list(filters),
    queryFn: () => fetchProducts(filters),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: productKeys.categories,
    queryFn: fetchCategories,
    staleTime: 60_000,
  });
}

export function useProductByBarcode() {
  return useMutation({
    mutationFn: fetchProductByBarcode,
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: productKeys.all });
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateProduct(id, payload),
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: productKeys.all });
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });
}
