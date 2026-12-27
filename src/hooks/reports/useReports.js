import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axios';

export const reportKeys = {
  all: ['reports'],
  query: (params) => ['reports', params],
};

/**
 * Fetch report rows.
 * @param {{ type: string, from?: string, to?: string }} params
 */
async function fetchReport(params) {
  const { data } = await api.get('/reports', { params });
  return data;
}

export function useReport(params, enabled = true) {
  return useQuery({
    queryKey: reportKeys.query(params),
    queryFn: () => fetchReport(params),
    enabled,
  });
}
