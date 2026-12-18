import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { createSale } from '../api/posApi';
import { productKeys } from '@/features/products/hooks/useProducts';
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboard';
import { reportKeys } from '@/features/reports/hooks/useReports';
import { inventoryKeys } from '@/features/inventory/hooks/useInventory';
import { t } from '@/config/strings';

export function useCompleteSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createSale,
    onSuccess: () => {
      toast.success(t.pos.completeSale);
      qc.invalidateQueries({ queryKey: productKeys.all });
      qc.invalidateQueries({ queryKey: inventoryKeys.all });
      qc.invalidateQueries({ queryKey: dashboardKeys.all });
      qc.invalidateQueries({ queryKey: reportKeys.all });
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['customers'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || t.common.error);
    },
  });
}
