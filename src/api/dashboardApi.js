import api from '@/lib/axios';

/** Fetch dashboard summary. */
export async function fetchDashboard(params = {}) {
  const { data } = await api.get('/dashboard', { params });
  return data;
}
