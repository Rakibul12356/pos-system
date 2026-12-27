import api from '@/lib/axios';

/**
 * List sales.
 * @param {object} params
 */
export async function fetchSales(params) {
  const { data } = await api.get('/sales', { params });
  return data;
}

/** Get sale detail. */
export async function fetchSale(id) {
  const { data } = await api.get(`/sales/${id}`);
  return data;
}

/** Create return against a sale. */
export async function createReturn(id, payload) {
  const { data } = await api.post(`/sales/${id}/returns`, payload);
  return data;
}
