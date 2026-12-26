import { createSeedDb } from './data/seed';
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

function ensureCustomerCodes(customers = []) {
  if (!customers.some((c) => !c.code)) return { customers, changed: false };
  let maxNum = customers.reduce((max, c) => {
    const m = /^CS-(\d+)$/i.exec(String(c.code || ''));
    return m ? Math.max(max, Number(m[1])) : max;
  }, 1000);
  // Assign oldest first so seeded customers get CS-1001..CS-1004 and new ones get CS-1005+
  const ordered = [...customers]
    .map((c, idx) => ({ c, idx }))
    .sort((a, b) => ((a.c.created_at || '') > (b.c.created_at || '') ? 1 : -1));
  const codes = new Array(customers.length);
  ordered.forEach(({ c, idx }) => {
    if (c.code) {
      codes[idx] = c.code;
    } else {
      maxNum += 1;
      codes[idx] = `CS-${maxNum}`;
    }
  });
  return {
    customers: customers.map((c, idx) => ({ ...c, code: codes[idx] })),
    changed: true,
  };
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

      const { customers: codedCustomers } = ensureCustomerCodes(next.customers);
      const merged = {
        ...next,
        seedVersion: 3,
        customers: codedCustomers,
        sales: [...(next.sales || []), ...missingSales],
        expenses: [...(next.expenses || []), ...missingExpenses],
        cashbook: [...(next.cashbook || []), ...missingCashbook],
        stockMovements: [...(next.stockMovements || []), ...missingMovements],
        sessions,
      };
      writeStorage(merged);
      return merged;
    }
    const { customers: codedCustomers, changed } = ensureCustomerCodes(stored.customers);
    if (changed) {
      const updated = { ...stored, customers: codedCustomers, sessions };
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
