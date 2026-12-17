import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Warehouse,
  Users,
  Truck,
  Receipt,
  Wallet,
  BarChart3,
  Settings,
} from 'lucide-react';

/** Sidebar items with required permission. */
export const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, permission: 'dashboard' },
  { to: '/pos', labelKey: 'nav.pos', icon: ShoppingCart, permission: 'pos' },
  { to: '/products', labelKey: 'nav.products', icon: Package, permission: 'products' },
  { to: '/inventory', labelKey: 'nav.inventory', icon: Warehouse, permission: 'inventory' },
  { to: '/customers', labelKey: 'nav.customers', icon: Users, permission: 'customers' },
  { to: '/suppliers', labelKey: 'nav.suppliers', icon: Truck, permission: 'suppliers' },
  { to: '/sales', labelKey: 'nav.sales', icon: Receipt, permission: 'sales' },
  { to: '/accounting', labelKey: 'nav.accounting', icon: Wallet, permission: 'accounting' },
  { to: '/reports', labelKey: 'nav.reports', icon: BarChart3, permission: 'reports' },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings, permission: 'settings' },
];
