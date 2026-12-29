import { createDefaultMonthlyExpenses, createSeedDb } from './data/seed';
import { env } from '@/config/env';
import { todayDhaka } from '@/lib/utils';

const KEY = env.storageKey;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readStorage() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeStorage(db) {
  const { sessions, ...rest } = db;
  localStorage.setItem(KEY, JSON.stringify(rest));
  // sessions stay in-memory + mirrored lightly
  localStorage.setItem(`${KEY}:sessions`, JSON.stringify(sessions || {}));
}

function dhakaDay(iso) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

function shiftIso(iso, deltaMs) {
  if (!iso || !deltaMs) return iso;
  return new Date(new Date(iso).getTime() + deltaMs).toISOString();
}

function shiftRecords(list = [], deltaMs, { syncExpenseDate = false } = {}) {
  return list.map((item) => {
    const created_at = shiftIso(item.created_at, deltaMs);
    if (!syncExpenseDate) return { ...item, created_at };
    return {
      ...item,
      created_at,
      expense_date: dhakaDay(created_at),
    };
  });
}

function ensurePrefixCodes(list = [], prefix = 'CS') {
  if (!list.some((item) => !item.code)) return { items: list, changed: false };
  const pattern = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  let maxNum = list.reduce((max, item) => {
    const m = pattern.exec(String(item.code || ''));
    return m ? Math.max(max, Number(m[1])) : max;
  }, 1000);
  const ordered = [...list]
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => ((a.item.created_at || '') > (b.item.created_at || '') ? 1 : -1));
  const codes = new Array(list.length);
  ordered.forEach(({ item, idx }) => {
    if (item.code) {
      codes[idx] = item.code;
    } else {
      maxNum += 1;
      codes[idx] = `${prefix}-${maxNum}`;
    }
  });
  return {
    items: list.map((item, idx) => ({ ...item, code: codes[idx] })),
    changed: true,
  };
}

function ensureSupplierOpeningPurchases(stored) {
  const suppliers = stored.suppliers || [];
  const purchases = [...(stored.purchases || [])];
  const supplierPayments = stored.supplierPayments || [];
  let changed = false;

  suppliers.forEach((sup) => {
    if ((sup.payable_balance || 0) <= 0) return;
    const hasPurchase = purchases.some((p) => p.supplier_id === sup.id);
    const hasPayment = supplierPayments.some((p) => p.supplier_id === sup.id);
    if (!hasPurchase && !hasPayment) {
      purchases.push({
        id: `pur_open_${sup.id}`,
        supplier_id: sup.id,
        items: [
          {
            product_id: stored.products?.[0]?.id || 'prd_open',
            name: 'Opening Stock Purchase',
            qty: 1,
            cost_price: sup.payable_balance,
          },
        ],
        total: sup.payable_balance,
        paid: 0,
        due: sup.payable_balance,
        status: 'due',
        method: 'cash',
        note: 'Opening supplier balance',
        branch_id: 'main',
        created_by: 'usr_admin',
        created_at: sup.created_at || new Date(Date.now() - 35 * 86400000).toISOString(),
      });
      changed = true;
    }
  });

  return { purchases, changed };
}

function ensureNotifications(stored) {
  if (Array.isArray(stored.notifications) && stored.notifications.length > 0) {
    return { notifications: stored.notifications, changed: false };
  }
  const notifications = [];
  const now = new Date().toISOString();
  (stored.products || [])
    .filter((p) => p.active && p.stock <= p.min_stock)
    .forEach((p) => {
      const out = p.stock <= 0;
      notifications.push({
        id: `ntf_stk_${p.id}`,
        type: 'stock',
        severity: out ? 'danger' : 'warning',
        title: out ? 'Out of Stock Alert' : 'Low Stock Alert',
        message: out
          ? `${p.name} is out of stock (0 ${p.unit} remaining)`
          : `${p.name} is running low (${p.stock} ${p.unit} left, min ${p.min_stock})`,
        ref_id: p.id,
        link: '/inventory',
        read: false,
        branch_id: 'main',
        created_at: now,
      });
    });

  [...(stored.sales || [])]
    .filter((s) => s.status !== 'void')
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, 4)
    .forEach((s, idx) => {
      notifications.push({
        id: `ntf_sale_${s.id}`,
        type: 'sale',
        severity: 'success',
        title: 'New Sale Completed',
        message: `${s.invoice_no} — ৳${(s.total / 100).toLocaleString('en-BD', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}${s.customer_name ? ` · ${s.customer_name}` : ''}`,
        ref_id: s.id,
        link: '/sales',
        read: idx >= 2,
        branch_id: 'main',
        created_by: s.created_by,
        created_at: s.created_at,
      });
    });

  return { notifications, changed: true };
}

function ensureStockBatches(stored) {
  const existing = [...(stored.stockBatches || [])];
  let changed = !Array.isArray(stored.stockBatches);
  (stored.products || []).forEach((p) => {
    const stock = Math.max(0, Number(p.stock) || 0);
    if (stock <= 0) return;
    const prodBatches = existing.filter((b) => b.product_id === p.id);
    const batchSum = prodBatches.reduce((s, b) => s + (b.remaining_qty || 0), 0);
    if (!prodBatches.length || batchSum !== stock) {
      // Remove stale batches for this product and seed a clean reconciling opening batch
      for (let i = existing.length - 1; i >= 0; i -= 1) {
        if (existing[i].product_id === p.id) existing.splice(i, 1);
      }
      existing.push({
        id: `bat_open_${p.id}`,
        product_id: p.id,
        purchase_id: null,
        initial_qty: stock,
        remaining_qty: stock,
        cost_price: p.cost_price,
        sale_price: p.sale_price,
        created_at: p.created_at || new Date().toISOString(),
      });
      changed = true;
    }
  });
  return { stockBatches: existing, changed };
}

function ensureMonthlyExpenses(stored) {
  const templates = Array.isArray(stored.monthlyExpenses)
    ? stored.monthlyExpenses
    : createDefaultMonthlyExpenses();
  let changed = !Array.isArray(stored.monthlyExpenses);

  const curMonth = todayDhaka().slice(0, 7);
  const templateByCat = {
    Rent: templates.find((t) => t.id === 'mexp_rent')?.id,
    Salary: templates.find((t) => t.id === 'mexp_salary')?.id,
    Electricity: templates.find((t) => t.id === 'mexp_electricity')?.id,
  };

  const expenses = (stored.expenses || []).map((e) => {
    if (e.monthly_expense_id) return e;
    const expMonth = (e.expense_date || dhakaDay(e.created_at)).slice(0, 7);
    const tplId = templateByCat[e.category];
    if (tplId && expMonth < curMonth && /^EXP-M/i.test(String(e.reference || ''))) {
      changed = true;
      return {
        ...e,
        monthly_expense_id: tplId,
        billing_month: expMonth,
      };
    }
    return e;
  });

  return { monthlyExpenses: templates, expenses, changed };
}

function hydrate() {
  const stored = readStorage();
  const sessionsRaw = localStorage.getItem(`${KEY}:sessions`);
  let sessions = {};
  try {
    sessions = sessionsRaw ? JSON.parse(sessionsRaw) : {};
  } catch {
    sessions = {};
  }

  if (stored?.products?.length) {
    if ((stored.seedVersion || 1) < 3) {
      const fresh = createSeedDb();
      let next = { ...stored };

      if ((stored.seedVersion || 1) < 2) {
        const cutoff7d = new Date();
        cutoff7d.setDate(cutoff7d.getDate() - 7);
        const cutoff7dIso = cutoff7d.toISOString();
        const cutoff3d = new Date();
        cutoff3d.setDate(cutoff3d.getDate() - 3);
        const cutoff3dIso = cutoff3d.toISOString();

        const catIds = new Set((next.categories || []).map((c) => c.id));
        const newCats = fresh.categories.filter((c) => !catIds.has(c.id));

        const oldSales = fresh.sales.filter((s) => s.created_at < cutoff7dIso);
        const oldSaleIds = new Set(oldSales.map((s) => s.id));

        const oldExpenses = fresh.expenses.filter((e) => e.created_at < cutoff3dIso);
        const oldExpenseIds = new Set(oldExpenses.map((e) => e.id));

        const extraCashbook = fresh.cashbook.filter(
          (c) => oldSaleIds.has(c.ref_id) || oldExpenseIds.has(c.ref_id),
        );

        next = {
          ...next,
          categories: [...(next.categories || []), ...newCats],
          sales: [...(next.sales || []), ...oldSales],
          expenses: [...(next.expenses || []), ...oldExpenses],
          cashbook: [...(next.cashbook || []), ...extraCashbook],
        };
      }

      const today = todayDhaka();
      const latestSaleDay = (next.sales || []).reduce((max, s) => {
        const d = dhakaDay(s.created_at);
        return d > max ? d : max;
      }, '');

      if (latestSaleDay && latestSaleDay < today) {
        const deltaMs =
          new Date(`${today}T00:00:00Z`).getTime() -
          new Date(`${latestSaleDay}T00:00:00Z`).getTime();
        next = {
          ...next,
          sales: shiftRecords(next.sales, deltaMs),
          expenses: shiftRecords(next.expenses, deltaMs, { syncExpenseDate: true }),
          cashbook: shiftRecords(next.cashbook, deltaMs),
          stockMovements: shiftRecords(next.stockMovements, deltaMs),
          payments: shiftRecords(next.payments, deltaMs),
          purchases: shiftRecords(next.purchases, deltaMs),
          returns: shiftRecords(next.returns, deltaMs),
        };
      }

      const existingSaleDays = new Set((next.sales || []).map((s) => dhakaDay(s.created_at)));
      const missingSales = fresh.sales.filter((s) => !existingSaleDays.has(dhakaDay(s.created_at)));
      const missingSaleIds = new Set(missingSales.map((s) => s.id));

      const existingExpDays = new Set(
        (next.expenses || []).map((e) => e.expense_date || dhakaDay(e.created_at)),
      );
      const missingExpenses = fresh.expenses.filter(
        (e) => !existingExpDays.has(e.expense_date || dhakaDay(e.created_at)),
      );
      const missingExpIds = new Set(missingExpenses.map((e) => e.id));

      const missingCashbook = fresh.cashbook.filter(
        (c) => missingSaleIds.has(c.ref_id) || missingExpIds.has(c.ref_id),
      );
      const missingMovements = fresh.stockMovements.filter((m) => missingSaleIds.has(m.ref_id));

      const { items: codedCustomers } = ensurePrefixCodes(next.customers, 'CS');
      const { items: codedSuppliers } = ensurePrefixCodes(next.suppliers, 'SUP');
      const { purchases: fixedPurchases } = ensureSupplierOpeningPurchases({
        ...next,
        purchases: next.purchases || [],
      });
      const { notifications: initNtfs } = ensureNotifications({
        ...next,
        sales: [...(next.sales || []), ...missingSales],
      });
      const { stockBatches: initBatches } = ensureStockBatches(next);
      const { monthlyExpenses: initMonthly, expenses: linkedExpenses } = ensureMonthlyExpenses({
        ...next,
        expenses: [...(next.expenses || []), ...missingExpenses],
      });
      const merged = {
        ...next,
        seedVersion: 9,
        customers: codedCustomers,
        suppliers: codedSuppliers,
        sales: [...(next.sales || []), ...missingSales],
        expenses: linkedExpenses,
        monthlyExpenses: initMonthly,
        cashbook: [...(next.cashbook || []), ...missingCashbook],
        stockMovements: [...(next.stockMovements || []), ...missingMovements],
        stockBatches: initBatches,
        purchases: fixedPurchases,
        notifications: initNtfs,
        sessions,
      };
      writeStorage(merged);
      return merged;
    }

    const { items: codedCustomers, changed: codesChanged } = ensurePrefixCodes(
      stored.customers,
      'CS',
    );
    const { items: codedSuppliers, changed: supCodesChanged } = ensurePrefixCodes(
      stored.suppliers,
      'SUP',
    );
    const { purchases: fixedPurchases, changed: purChanged } =
      (stored.seedVersion || 1) < 4
        ? ensureSupplierOpeningPurchases(stored)
        : { purchases: stored.purchases, changed: false };
    const { notifications: initNtfs, changed: ntfChanged } =
      (stored.seedVersion || 1) < 5
        ? ensureNotifications(stored)
        : { notifications: stored.notifications || [], changed: false };
    const { stockBatches: initBatches, changed: batChanged } =
      (stored.seedVersion || 1) < 6
        ? ensureStockBatches(stored)
        : { stockBatches: stored.stockBatches || [], changed: false };
    const {
      monthlyExpenses: initMonthly,
      expenses: linkedExpenses,
      changed: monthlyChanged,
    } =
      (stored.seedVersion || 1) < 9
        ? ensureMonthlyExpenses(stored)
        : {
            monthlyExpenses: stored.monthlyExpenses || [],
            expenses: stored.expenses || [],
            changed: false,
          };
    if (
      codesChanged ||
      supCodesChanged ||
      purChanged ||
      ntfChanged ||
      batChanged ||
      monthlyChanged ||
      (stored.seedVersion || 1) < 9
    ) {
      const updated = {
        ...stored,
        seedVersion: 9,
        customers: codedCustomers,
        suppliers: codedSuppliers,
        purchases: fixedPurchases,
        notifications: initNtfs,
        stockBatches: initBatches,
        monthlyExpenses: initMonthly,
        expenses: linkedExpenses,
        sessions,
      };
      writeStorage(updated);
      return updated;
    }
    return { ...stored, sessions };
  }
  const fresh = createSeedDb();
  fresh.sessions = sessions;
  writeStorage(fresh);
  return fresh;
}

/** LocalStorage-backed mock database. */
export const db = hydrate();

export function persist() {
  writeStorage(db);
}

export function resetDb() {
  const fresh = createSeedDb();
  Object.keys(db).forEach((key) => {
    delete db[key];
  });
  Object.assign(db, fresh);
  persist();
}

export function getUserFromAuth(authHeader) {
  const token = String(authHeader || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  let userId = db.sessions?.[token];
  if (!userId && token.startsWith('demo.')) {
    userId = token.split('.')[1];
    db.sessions = db.sessions || {};
    db.sessions[token] = userId;
    persist();
  }
  if (!userId) return null;
  return db.users.find((u) => u.id === userId && u.active) || null;
}

export function publicUser(user) {
  if (!user) return null;
  const { password: _pw, ...rest } = user;
  return rest;
}

export function delay(ms = 120 + Math.random() * 180) {
  return new Promise((r) => setTimeout(r, ms));
}

export function snapshot() {
  return clone(db);
}
