import { useQuery } from '@tanstack/react-query';
import { fetchDashboard } from '@/api/dashboardApi';

export const dashboardKeys = {
  all: ['dashboard'],
  summary: (range = '7d', diffRange = '7d') => ['dashboard', 'summary', range, diffRange],
};

export function useDashboard(range = '7d', diffRange = '7d') {
  return useQuery({
    queryKey: dashboardKeys.summary(range, diffRange),
    queryFn: () => fetchDashboard({ range, diffRange }),
    placeholderData: (prev) => prev,
  });
}
