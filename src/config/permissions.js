/** Role permission map — sidebar & RoleGuard use this. */
export const ROLES = {
  ADMIN: 'admin',
  CASHIER: 'cashier',
};

/**
 * Permission keys used across the app.
 * @typedef {'dashboard'|'pos'|'products'|'inventory'|'customers'|'suppliers'|'sales'|'accounting'|'reports'|'notifications'|'settings'|'sales.own'} Permission
 */

/** @type {Record<string, Permission[]>} */
export const ROLE_PERMISSIONS = {
  admin: [
    'dashboard',
    'pos',
    'products',
    'inventory',
    'customers',
    'suppliers',
    'sales',
    'accounting',
    'reports',
    'notifications',
    'settings',
  ],
  cashier: ['pos', 'sales.own', 'notifications'],
};

/**
 * @param {string} role
 * @param {Permission} permission
 */
export function hasPermission(role, permission) {
  const list = ROLE_PERMISSIONS[role] || [];
  if (list.includes(permission)) return true;
  if (permission === 'sales' && list.includes('sales.own')) return true;
  return false;
}
