import api from '@/lib/axios';

/**
 * Create a completed sale.
 * @param {object} payload
 */
export async function createSale(payload) {
  const { data } = await api.post('/sales', payload);
  return data;
}

/** List held bills for current user. */
export async function listHeldBills() {
  const { data } = await api.get('/pos/held');
  return data;
}

/** Persist a held bill. */
export async function holdBillRemote(payload) {
  const { data } = await api.post('/pos/held', payload);
  return data;
}

/** Delete a held bill. */
export async function deleteHeldBill(id) {
  const { data } = await api.delete(`/pos/held/${id}`);
  return data;
}
