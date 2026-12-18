import { useQuery } from '@tanstack/react-query';
import { fetchDashboard } from '@/features/dashboard/api/dashboardApi';

export const dashboardKeys = {
  all: ['dashboard'],
  summary: ['dashboard', 'summary'],
};

export function useDashboard() {
  return useQuery({
    queryKey: dashboardKeys.summary,
    queryFn: fetchDashboard,
  });
}
