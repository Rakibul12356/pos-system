/** Role permission map — sidebar & RoleGuard use this. */
export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  CASHIER: 'cashier',
};

/**
 * Permission keys used across the app.
 * @typedef {'dashboard'|'pos'|'products'|'inventory'|'customers'|'suppliers'|'sales'|'accounting'|'reports'|'settings'|'sales.own'} Permission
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
    'settings',
  ],
  manager: [
    'dashboard',
    'pos',
    'products',
    'inventory',
    'customers',
    'suppliers',
    'sales',
    'accounting',
    'reports',
  ],
  cashier: ['pos', 'sales.own'],
};

/**
 * @param {string} role
 * @param {Permission} permission
 */
export function hasPermission(role, permission) {
  const list = ROLE_PERMISSIONS[role] || [];
  if (list.includes(permission)) return true;
  // cashiers with sales.own can open sales history (filtered server-side)
  if (permission === 'sales' && list.includes('sales.own')) return true;
  return false;
}
