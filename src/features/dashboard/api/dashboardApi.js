import api from '@/lib/axios';

/** Fetch dashboard summary. */
export async function fetchDashboard() {
  const { data } = await api.get('/dashboard');
  return data;
}
