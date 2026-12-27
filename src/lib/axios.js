import { localRequest } from '@/mocks/localRouter';
import { useAuthStore } from '@/store/authStore';

/**
 * Frontend-only client with axios-like API.
 * All calls hit the localStorage mock router — no network / MSW.
 */
function withAuthHeaders(config = {}) {
  const headers = { ...(config.headers || {}) };
  const token = useAuthStore.getState().token;
  if (token) headers.Authorization = `Bearer ${token}`;
  return { ...config, headers };
}

async function request(method, url, data, config = {}) {
  try {
    return await localRequest(method, url, data, withAuthHeaders(config));
  } catch (error) {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    throw error;
  }
}

const api = {
  get: (url, config) => request('get', url, null, config),
  post: (url, data, config) => request('post', url, data, config),
  put: (url, data, config) => request('put', url, data, config),
  delete: (url, config) => request('delete', url, null, config),
};

export default api;
