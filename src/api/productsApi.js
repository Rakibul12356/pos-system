import api from '@/lib/axios';

/**
 * List products with filters.
 * @param {object} params
 */
export async function fetchProducts(params = {}) {
  const { data } = await api.get('/products', { params });
  return data;
}

/** Fetch single product. */
export async function fetchProduct(id) {
  const { data } = await api.get(`/products/${id}`);
  return data;
}

/** Lookup by barcode. */
export async function fetchProductByBarcode(code) {
  const { data } = await api.get(`/products/barcode/${encodeURIComponent(code)}`);
  return data;
}

/** Create product. */
export async function createProduct(payload) {
  const { data } = await api.post('/products', payload);
  return data;
}

/** Update product. */
export async function updateProduct(id, payload) {
  const { data } = await api.put(`/products/${id}`, payload);
  return data;
}

/** List categories. */
export async function fetchCategories() {
  const { data } = await api.get('/categories');
  return data;
}

/** Create category or subcategory. */
export async function createCategory(payload) {
  const { data } = await api.post('/categories', payload);
  return data;
}

/** Update category or subcategory. */
export async function updateCategory(id, payload) {
  const { data } = await api.put(`/categories/${id}`, payload);
  return data;
}

/** Delete category or subcategory. */
export async function deleteCategory(id) {
  const { data } = await api.delete(`/categories/${id}`);
  return data;
}
