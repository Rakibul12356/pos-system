import { useQuery } from '@tanstack/react-query';
import { fetchDashboard } from '@/api/dashboardApi';

export const dashboardKeys = {
  all: ['dashboard'],
  summary: (range = '7d', diffRange = '7d', pnlRange = '7d') => [
    'dashboard',
    'summary',
    range,
    diffRange,
    pnlRange,
  ],
};

export function useDashboard(range = '7d', diffRange = '7d', pnlRange = '7d') {
  return useQuery({
    queryKey: dashboardKeys.summary(range, diffRange, pnlRange),
    queryFn: () => fetchDashboard({ range, diffRange, pnlRange }),
    placeholderData: (prev) => prev,
  });
}
