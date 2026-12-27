import api from '@/lib/axios';

/** List customers. */
export async function fetchCustomers(params) {
  const { data } = await api.get('/customers', { params });
  return data;
}

/** Get customer profile. */
export async function fetchCustomer(id) {
  const { data } = await api.get(`/customers/${id}`);
  return data;
}

/** Create customer. */
export async function createCustomer(payload) {
  const { data } = await api.post('/customers', payload);
  return data;
}

/** Receive due payment. */
export async function receiveCustomerPayment(id, payload) {
  const { data } = await api.post(`/customers/${id}/payments`, payload);
  return data;
}

/** List suppliers. */
export async function fetchSuppliers(params) {
  const { data } = await api.get('/suppliers', { params });
  return data;
}

/** Get supplier profile & purchase history. */
export async function fetchSupplier(id) {
  const { data } = await api.get(`/suppliers/${id}`);
  return data;
}

/** Create supplier. */
export async function createSupplier(payload) {
  const { data } = await api.post('/suppliers', payload);
  return data;
}

/** Pay supplier payable. */
export async function paySupplier(id, payload) {
  const { data } = await api.post(`/suppliers/${id}/payments`, payload);
  return data;
}
