import api from '@/lib/axios';

/**
 * Login with email/password.
 * @param {{ email: string, password: string }} payload
 */
export async function loginRequest(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

/** Fetch current user. */
export async function meRequest() {
  const { data } = await api.get('/auth/me');
  return data;
}

/** Logout current session. */
export async function logoutRequest() {
  const { data } = await api.post('/auth/logout');
  return data;
}
