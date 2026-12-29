import { db, delay, getUserFromAuth, persist, publicUser } from './db';
import { todayDhaka, uid } from '@/lib/utils';
import { allocateFifo } from '@/lib/fifo';

function ok(data, status = 200) {
  return { data, status };
}

function err(message, status = 400) {
  const error = new Error(message);
  error.response = { status, data: { message } };
  throw error;
}

function requireUser(headers) {
  const user = getUserFromAuth(headers?.Authorization || headers?.authorization);
  if (!user) err('Unauthorized', 401);
  return user;
}

function match(path, pattern) {
  const pp = pattern.split('/').filter(Boolean);
  const sp = path.split('/').filter(Boolean);
  if (pp.length !== sp.length) return null;
  const params = {};
  for (let i = 0; i < pp.length; i += 1) {
    if (pp[i].startsWith(':')) params[pp[i].slice(1)] = decodeURIComponent(sp[i]);
    else if (pp[i] !== sp[i]) return null;
  }
  return params;
}

function dhakaDateStr(iso) {
  const str = String(iso || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(str));
}

function dhakaTimestampForDay(dayStr, fallbackIso) {
  if (!dayStr || dayStr === todayDhaka()) return fallbackIso || new Date().toISOString();
  return new Date(`${dayStr}T12:00:00+06:00`).toISOString();
}

function saleDate(sale) {
  return dhakaDateStr(sale.created_at);
}

function expDate(expense) {
  return expense.expense_date || saleDate(expense);
}

function findBarcodeConflict(barcodes, excludeId) {
  for (const bc of barcodes || []) {
    const hit = db.products.find((p) => p.id !== excludeId && (p.barcodes || []).includes(bc));
    if (hit) return bc;
  }
  return null;
}

function formatBdtShort(paisa) {
  return `৳${(Number(paisa || 0) / 100).toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function pushNotification(ntf) {
  db.notifications = db.notifications || [];
  db.notifications.unshift({
    id: uid('ntf'),
    read: false,
    branch_id: 'main',
    created_at: new Date().toISOString(),
    ...ntf,
  });
  if (db.notifications.length > 200) {
    db.notifications = db.notifications.slice(0, 200);
  }
}

function syncProductStockNotification(prod, createdAt) {
  if (!prod) return;
  db.notifications = db.notifications || [];
  if (prod.stock > prod.min_stock) {
    db.notifications.forEach((n) => {
      if (n.type === 'stock' && n.ref_id === prod.id && !n.read) {
        n.read = true;
      }
    });
    return;
  }
  const severity = prod.stock <= 0 ? 'danger' : 'warning';
  const title = prod.stock <= 0 ? 'Out of Stock Alert' : 'Low Stock Alert';
  const message =
    prod.stock <= 0
      ? `${prod.name} is out of stock (0 ${prod.unit} remaining)`
      : `${prod.name} is running low (${prod.stock} ${prod.unit} left, min ${prod.min_stock})`;

  const existing = db.notifications.find(
    (n) => n.type === 'stock' && n.ref_id === prod.id && !n.read,
  );
  if (existing) {
    existing.severity = severity;
    existing.title = title;
    existing.message = message;
    existing.created_at = createdAt || new Date().toISOString();
    return;
  }
  pushNotification({
    type: 'stock',
    severity,
    title,
    message,
    ref_id: prod.id,
    link: '/inventory',
    created_at: createdAt || new Date().toISOString(),
  });
}

function inRange(iso, from, to) {
  const d = dhakaDateStr(iso);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

function getProductBatches(productId) {
  return (db.stockBatches || [])
    .filter((b) => b.product_id === productId && (b.remaining_qty || 0) > 0)
    .sort((a, b) => (a.created_at > b.created_at ? 1 : -1));
}

function getProductStockValue(prod) {
  const open = getProductBatches(prod.id);
  if (!open.length) return (prod.stock || 0) * (prod.cost_price || 0);
  return open.reduce((s, b) => s + b.remaining_qty * b.cost_price, 0);
}

function syncProductFromBatches(prod) {
  if (!prod) return;
  const open = getProductBatches(prod.id);
  if (!open.length) {
    prod.stock = 0;
    return;
  }
  const totalStock = open.reduce((s, b) => s + b.remaining_qty, 0);
  const totalValue = open.reduce((s, b) => s + b.remaining_qty * b.cost_price, 0);
  prod.stock = totalStock;
  prod.cost_price = Math.round(totalValue / totalStock);
  prod.sale_price = open[0].sale_price ?? prod.sale_price;
}

function enrichProduct(p) {
  const batches = getProductBatches(p.id);
  const stock_value = batches.length
    ? batches.reduce((s, b) => s + b.remaining_qty * b.cost_price, 0)
    : (p.stock || 0) * (p.cost_price || 0);
  return {
    ...p,
    category_name: db.categories.find((c) => c.id === p.category_id)?.name,
    subcategory_name: p.subcategory_id
      ? db.categories.find((c) => c.id === p.subcategory_id)?.name || null
      : null,
    batches,
    stock_value,
  };
}

function effectiveSale(sale) {
  if (!sale || sale.status === 'void') {
    return {
      total: 0,
      netRevenue: 0,
      vat: 0,
      cost: 0,
      profit: 0,
      active: false,
      returnedQtyByProduct: {},
    };
  }
  const rawCost = (sale.items || []).reduce(
    (c, i) => c + (i.total_cost != null ? i.total_cost : (i.cost_price || 0) * (i.qty || 0)),
    0,
  );
  const saleReturns = (db.returns || []).filter((r) => r.sale_id === sale.id);
  const returnedQtyByProduct = {};
  saleReturns.forEach((ret) => {
    (ret.items || []).forEach((ri) => {
      returnedQtyByProduct[ri.product_id] =
        (returnedQtyByProduct[ri.product_id] || 0) + (Number(ri.qty) || 0);
    });
  });

  if (sale.returned_amount != null) {
    const total = Math.max(0, (sale.total || 0) - (sale.returned_amount || 0));
    const netRevenue = Math.max(
      0,
      (sale.subtotal || 0) -
        (sale.discount || 0) -
        ((sale.returned_subtotal || 0) - (sale.returned_discount || 0)),
    );
    const vat = Math.max(0, (sale.vat || 0) - (sale.returned_vat || 0));
    const cost = Math.max(0, rawCost - (sale.returned_cost || 0));
    return {
      total,
      netRevenue,
      vat,
      cost,
      profit: netRevenue - cost,
      active: total > 0,
      returnedQtyByProduct,
    };
  }

  if (sale.status === 'returned') {
    const returnedCost = (sale.items || []).reduce(
      (c, i) =>
        c + (i.cost_price || 0) * Math.min(i.qty || 0, returnedQtyByProduct[i.product_id] || 0),
      0,
    );
    const returnedAmt = saleReturns.reduce((s, r) => s + (r.refund || 0), 0);
    const ratio = sale.total > 0 ? Math.min(1, returnedAmt / sale.total) : 1;
    const total = Math.max(0, (sale.total || 0) - returnedAmt);
    const netRevenue = Math.max(
      0,
      Math.round(((sale.subtotal || 0) - (sale.discount || 0)) * (1 - ratio)),
    );
    const vat = Math.max(0, Math.round((sale.vat || 0) * (1 - ratio)));
    const cost = Math.max(0, rawCost - returnedCost);
    return {
      total,
      netRevenue,
      vat,
      cost,
      profit: netRevenue - cost,
      active: total > 0,
      returnedQtyByProduct,
    };
  }

  const netRevenue = Math.max(0, (sale.subtotal || 0) - (sale.discount || 0));
  return {
    total: sale.total || 0,
    netRevenue,
    vat: sale.vat || 0,
    cost: rawCost,
    profit: netRevenue - rawCost,
    active: true,
    returnedQtyByProduct,
  };
}

/**
 * LocalStorage mock API router (axios-compatible shape).
 * @param {'get'|'post'|'put'|'delete'} method
 * @param {string} url
 * @param {any} body
 * @param {{ headers?: Record<string,string>, params?: Record<string,any> }} [config]
 */
export async function localRequest(method, url, body, config = {}) {
  await delay();
  const path = String(url).replace(/^\/api/, '').split('?')[0];
  const params = { ...(config.params || {}) };
  if (url.includes('?')) {
    new URL(url, 'http://local').searchParams.forEach((v, k) => {
      if (params[k] == null) params[k] = v;
    });
  }
  const headers = config.headers || {};
  const m = method.toLowerCase();

  // Auth
  if (m === 'post' && path === '/auth/login') {
    const user = db.users.find(
      (u) => u.email === body.email && u.password === body.password && u.active,
    );
    if (!user) err('Invalid email or password', 401);
    const token = `demo.${user.id}.${uid('tok')}`;
    db.sessions = db.sessions || {};
    db.sessions[token] = user.id;
    persist();
    return ok({ token, user: publicUser(user) });
  }
  if (m === 'get' && path === '/auth/me') {
    const user = requireUser(headers);
    return ok({ user: publicUser(user) });
  }
  if (m === 'post' && path === '/auth/logout') {
    const token = String(headers.Authorization || '').replace(/^Bearer\s+/i, '');
    if (token && db.sessions) delete db.sessions[token];
    persist();
    return ok({ ok: true });
  }

  // Dashboard
  if (m === 'get' && path === '/dashboard') {
    requireUser(headers);
    const today = todayDhaka();
    const dhakaKey = (date) =>
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Dhaka',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(date);

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = dhakaKey(yesterdayDate);

    const activeSales = db.sales.filter((s) => effectiveSale(s).active);
    const todaySales = activeSales.filter((s) => saleDate(s) === today);
    const yesterdaySales = activeSales.filter((s) => saleDate(s) === yesterday);

    const sumTotal = (list) => list.reduce((s, x) => s + effectiveSale(x).total, 0);
    const sumProfit = (list) => list.reduce((sum, sale) => sum + effectiveSale(sale).profit, 0);

    const today_sales = sumTotal(todaySales);
    const today_profit = sumProfit(todaySales);
    const yesterday_sales = sumTotal(yesterdaySales);
    const today_orders = todaySales.length;

    const weekKeys = new Set();
    for (let i = 0; i < 7; i += 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      weekKeys.add(dhakaKey(d));
    }
    const week_sales = sumTotal(activeSales.filter((s) => weekKeys.has(saleDate(s))));

    const monthPrefix = today.slice(0, 7);
    const monthSalesList = activeSales.filter((s) => saleDate(s).startsWith(monthPrefix));
    const month_sales = sumTotal(monthSalesList);
    const month_profit = sumProfit(monthSalesList);
    const month_orders = monthSalesList.length;

    const due_total = db.customers.reduce((s, c) => s + c.due_balance, 0);
    const supplier_due_total = db.suppliers.reduce((s, sup) => s + (sup.payable_balance || 0), 0);
    const supplier_due_count = db.suppliers.filter((sup) => (sup.payable_balance || 0) > 0).length;
    const today_expenses = db.expenses
      .filter((e) => expDate(e) === today)
      .reduce((s, e) => s + e.amount, 0);
    const monthExpenseList = db.expenses.filter((e) => expDate(e).startsWith(monthPrefix));
    const month_expenses = monthExpenseList.reduce((s, e) => s + e.amount, 0);
    const month_expenses_count = monthExpenseList.length;
    const monthPurchaseList = db.purchases.filter((p) => saleDate(p).startsWith(monthPrefix));
    const month_purchases = monthPurchaseList.reduce((s, p) => s + (p.total || 0), 0);
    const month_purchases_count = monthPurchaseList.length;

    const cash_balance = db.cashbook.reduce((s, e) => {
      if (e.method && e.method !== 'cash') return s;
      return s + (e.type === 'in' ? e.amount : -e.amount);
    }, 0);

    const low_stock = db.products
      .filter((p) => p.active && p.stock <= p.min_stock)
      .sort((a, b) => a.stock - b.stock)
      .map((p) => ({
        id: p.id,
        name: p.name,
        stock: p.stock,
        min_stock: p.min_stock,
        unit: p.unit,
      }));

    const sumCost = (list) =>
      list.reduce((sum, sale) => sum + effectiveSale(sale).cost, 0);

    const buildSeries = (rangeVal) => {
      const rows = [];
      if (rangeVal === '3m' || rangeVal === '6m' || rangeVal === '12m') {
        const months = rangeVal === '3m' ? 3 : rangeVal === '6m' ? 6 : 12;
        const [year, month] = today.split('-').map(Number);
        for (let i = months - 1; i >= 0; i -= 1) {
          const d = new Date(Date.UTC(year, month - 1 - i, 1));
          const monthKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
          const label = new Intl.DateTimeFormat('en-US', {
            month: 'short',
            year: '2-digit',
            timeZone: 'UTC',
          }).format(d);
          const monthSales = activeSales.filter((s) => saleDate(s).startsWith(monthKey));
          const monthExpenses = db.expenses.filter((e) => expDate(e).startsWith(monthKey));
          rows.push({
            date: monthKey,
            label,
            total: sumTotal(monthSales),
            cost: sumCost(monthSales),
            profit: sumProfit(monthSales),
            expense: monthExpenses.reduce((s, e) => s + e.amount, 0),
            orders: monthSales.length,
          });
        }
        return rows;
      }

      const days = rangeVal === '15d' ? 15 : rangeVal === '30d' ? 30 : 7;
      for (let i = days - 1; i >= 0; i -= 1) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = dhakaKey(d);
        const [y, mth, dayNum] = key.split('-').map(Number);
        const shortLabel = new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }).format(new Date(Date.UTC(y, mth - 1, dayNum)));
        const daySales = activeSales.filter((s) => saleDate(s) === key);
        const dayExpenses = db.expenses.filter((e) => expDate(e) === key);
        rows.push({
          date: key,
          shortLabel,
          total: sumTotal(daySales),
          cost: sumCost(daySales),
          profit: sumProfit(daySales),
          expense: dayExpenses.reduce((s, e) => s + e.amount, 0),
          orders: daySales.length,
        });
      }
      return rows;
    };

    const sales_chart = buildSeries(String(params.range || '7d'));
    const sales_diff_chart = buildSeries(String(params.diffRange || '7d'));
    const sales_profit_expense_chart = buildSeries(String(params.pnlRange || '7d'));

    const tally = {};
    activeSales.forEach((sale) => {
      const eff = effectiveSale(sale);
      sale.items.forEach((item) => {
        const netQty = Math.max(0, item.qty - (eff.returnedQtyByProduct[item.product_id] || 0));
        if (netQty <= 0) return;
        const unitEff = item.qty > 0 ? item.line_total / item.qty : item.unit_price;
        tally[item.product_id] = tally[item.product_id] || {
          product_id: item.product_id,
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        tally[item.product_id].qty += netQty;
        tally[item.product_id].revenue += Math.round(unitEff * netQty);
      });
    });

    const payment_mix = {};
    activeSales.forEach((sale) => {
      const eff = effectiveSale(sale);
      const dueAmt = sale.due_amount || 0;
      const netPaidTarget = Math.max(0, eff.total - dueAmt);
      const rawPaid = (sale.payments || []).reduce(
        (s, pay) => (pay.method !== 'due' ? s + (pay.amount || 0) : s),
        0,
      );
      const paidScale = rawPaid > 0 ? netPaidTarget / rawPaid : 1;
      (sale.payments || []).forEach((pay) => {
        if (pay.method === 'due') return;
        const amt = Math.round((pay.amount || 0) * paidScale);
        if (amt <= 0) return;
        const method = pay.method || 'cash';
        payment_mix[method] = payment_mix[method] || { method, amount: 0, count: 0 };
        payment_mix[method].amount += amt;
        payment_mix[method].count += 1;
      });
      if (dueAmt > 0) {
        payment_mix.due = payment_mix.due || { method: 'due', amount: 0, count: 0 };
        payment_mix.due.amount += dueAmt;
        payment_mix.due.count += 1;
      }
    });

    const cashierNames = Object.fromEntries(db.users.map((u) => [u.id, u.name]));

    return ok({
      today_sales,
      today_profit,
      today_orders,
      yesterday_sales,
      week_sales,
      month_sales,
      month_profit,
      month_orders,
      today_expenses,
      month_expenses,
      month_expenses_count,
      month_purchases,
      month_purchases_count,
      cash_balance,
      due_total,
      supplier_due_total,
      supplier_due_count,
      products_count: db.products.filter((p) => p.active).length,
      customers_count: db.customers.length,
      invoices_count: activeSales.length,
      low_stock_count: low_stock.length,
      low_stock,
      sales_chart,
      sales_diff_chart,
      sales_profit_expense_chart,
      top_products: Object.values(tally)
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 6),
      payment_mix: Object.values(payment_mix).sort((a, b) => b.amount - a.amount),
      recent_sales: [...activeSales]
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .slice(0, 8)
        .map((s) => ({
          id: s.id,
          invoice_no: s.invoice_no,
          total: effectiveSale(s).total,
          status: s.status,
          customer_name: s.customer_name,
          cashier_name: cashierNames[s.created_by] || '—',
          created_at: s.created_at,
        })),
      due_customers: [...db.customers]
        .filter((c) => c.due_balance > 0)
        .sort((a, b) => b.due_balance - a.due_balance)
        .slice(0, 5)
        .map((c) => ({
          id: c.id,
          name: c.name,
          mobile: c.mobile,
          due_balance: c.due_balance,
        })),
    });
  }

  // Categories
  if (m === 'get' && path === '/categories') {
    requireUser(headers);
    return ok(
      db.categories.map((c) => ({
        ...c,
        parent_id: c.parent_id || null,
      })),
    );
  }
  if (m === 'post' && path === '/categories') {
    const actor = requireUser(headers);
    if (actor.role !== 'admin') err('Forbidden', 403);
    const name = String(body.name || '').trim();
    if (!name) err('Category name is required', 400);
    const parentId = body.parent_id || null;
    if (parentId) {
      const parent = db.categories.find((c) => c.id === parentId);
      if (!parent) err('Parent category not found', 404);
      if (parent.parent_id) err('Subcategory cannot have its own subcategory', 400);
    }
    const dup = db.categories.find(
      (c) =>
        (c.parent_id || null) === parentId &&
        c.name.toLowerCase() === name.toLowerCase(),
    );
    if (dup) err('Category already exists', 400);
    const category = {
      id: uid('cat'),
      name,
      parent_id: parentId,
      sort: db.categories.length + 1,
    };
    db.categories.push(category);
    persist();
    return ok(category, 201);
  }
  {
    const p = match(path, '/categories/:id');
    if (m === 'put' && p) {
      const actor = requireUser(headers);
      if (actor.role !== 'admin') err('Forbidden', 403);
      const idx = db.categories.findIndex((c) => c.id === p.id);
      if (idx < 0) err('Not found', 404);
      const name = String(body.name ?? db.categories[idx].name).trim();
      if (!name) err('Category name is required', 400);
      const parentId =
        body.parent_id === undefined ? db.categories[idx].parent_id || null : body.parent_id || null;
      if (parentId === p.id) err('Category cannot be its own parent', 400);
      const hasChildren = db.categories.some((c) => c.parent_id === p.id);
      if (hasChildren && parentId) err('Category with subcategories cannot become a subcategory', 400);
      if (parentId) {
        const parent = db.categories.find((c) => c.id === parentId);
        if (!parent) err('Parent category not found', 404);
        if (parent.parent_id) err('Subcategory cannot have its own subcategory', 400);
      }
      const dup = db.categories.find(
        (c) =>
          c.id !== p.id &&
          (c.parent_id || null) === parentId &&
          c.name.toLowerCase() === name.toLowerCase(),
      );
      if (dup) err('Category already exists', 400);
      db.categories[idx] = {
        ...db.categories[idx],
        name,
        parent_id: parentId,
      };
      persist();
      return ok(db.categories[idx]);
    }
    if (m === 'delete' && p) {
      const actor = requireUser(headers);
      if (actor.role !== 'admin') err('Forbidden', 403);
      const idx = db.categories.findIndex((c) => c.id === p.id);
      if (idx < 0) err('Not found', 404);
      if (db.categories.some((c) => c.parent_id === p.id)) {
        err('Remove subcategories first', 400);
      }
      if (db.products.some((pr) => pr.category_id === p.id || pr.subcategory_id === p.id)) {
        err('Category is used by products', 400);
      }
      db.categories.splice(idx, 1);
      persist();
      return ok({ ok: true });
    }
  }

  // Products barcode
  {
    const p = match(path, '/products/barcode/:code');
    if (m === 'get' && p) {
      requireUser(headers);
      const product = db.products.find((x) => (x.barcodes || []).includes(p.code));
      if (!product) err('Not found', 404);
      return ok(enrichProduct(product));
    }
  }

  // Products list / detail / create / update
  if (m === 'get' && path === '/products') {
    requireUser(headers);
    const q = String(params.q || '').toLowerCase();
    const category = params.category || '';
    const active = params.active;
    const stockStatus = String(params.stockStatus || '').trim();
    const page = Number(params.page || 1);
    const pageSize = Number(params.pageSize || 10);
    const sortBy = params.sortBy || 'name';
    const sortDir = params.sortDir || 'asc';
    let list = [...db.products];
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          (p.barcodes || []).some((b) => b.includes(q)),
      );
    }
    if (category) {
      list = list.filter((p) => p.category_id === category || p.subcategory_id === category);
    }
    if (active === 'true') list = list.filter((p) => p.active);
    if (active === 'false') list = list.filter((p) => !p.active);
    if (stockStatus === 'in') list = list.filter((p) => p.stock > p.min_stock);
    if (stockStatus === 'low') list = list.filter((p) => p.stock > 0 && p.stock <= p.min_stock);
    if (stockStatus === 'out') list = list.filter((p) => p.stock <= 0);
    list.sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      if (av === bv) return 0;
      const cmp = av > bv ? 1 : -1;
      return sortDir === 'desc' ? -cmp : cmp;
    });
    const total = list.length;
    const start = (page - 1) * pageSize;
    const data = list.slice(start, start + pageSize).map(enrichProduct);
    return ok({ data, total, page, pageSize });
  }

  {
    const p = match(path, '/products/:id');
    if (m === 'get' && p) {
      requireUser(headers);
      const product = db.products.find((x) => x.id === p.id);
      if (!product) err('Not found', 404);
      return ok(enrichProduct(product));
    }
    if (m === 'put' && p) {
      requireUser(headers);
      const idx = db.products.findIndex((x) => x.id === p.id);
      if (idx < 0) err('Not found', 404);
      const conflict = findBarcodeConflict(body.barcodes || [], p.id);
      if (conflict) err(`Barcode already used: ${conflict}`, 400);
      const now = new Date().toISOString();
      db.products[idx] = {
        ...db.products[idx],
        ...body,
        stock: db.products[idx].stock,
        subcategory_id: body.subcategory_id || null,
        id: p.id,
        updated_at: now,
      };
      const openBatches = getProductBatches(p.id);
      if (body.sale_price != null && openBatches.length) {
        const nextSale = Number(body.sale_price) || 0;
        openBatches.forEach((b) => {
          b.sale_price = nextSale;
        });
      }
      if (body.cost_price != null && openBatches.length === 1) {
        openBatches[0].cost_price = Number(body.cost_price) || 0;
      }
      if (openBatches.length) syncProductFromBatches(db.products[idx]);
      syncProductStockNotification(db.products[idx], now);
      persist();
      return ok(enrichProduct(db.products[idx]));
    }
  }

  if (m === 'post' && path === '/products') {
    const user = requireUser(headers);
    const conflict = findBarcodeConflict(body.barcodes || []);
    if (conflict) err(`Barcode already used: ${conflict}`, 400);
    const now = new Date().toISOString();
    const initialStock = Number(body.stock) || 0;
    const costPrice = Number(body.cost_price) || 0;
    const supplierId = body.supplier_id || null;
    const pay = body.purchase_payment;
    const purchaseTotal = initialStock * costPrice;

    let paid = purchaseTotal;
    let due = 0;
    if (pay && purchaseTotal > 0) {
      if (pay.status === 'due') {
        paid = 0;
        due = purchaseTotal;
      } else if (pay.status === 'partial') {
        paid = Math.min(purchaseTotal, Math.max(0, Number(pay.paid_amount) || 0));
        due = purchaseTotal - paid;
      }
      if (due > 0 && !supplierId) {
        err('Supplier is required for due purchases', 400);
      }
    }

    const product = {
      id: uid('prd'),
      name: body.name,
      category_id: body.category_id,
      subcategory_id: body.subcategory_id || null,
      brand: body.brand || '',
      unit: body.unit || 'pc',
      cost_price: costPrice,
      sale_price: Number(body.sale_price) || 0,
      barcodes: body.barcodes || [],
      image: body.image || null,
      stock: initialStock,
      min_stock: Number(body.min_stock) || 0,
      supplier_id: supplierId,
      active: body.active !== false,
      branch_id: 'main',
      created_at: now,
      created_by: user.id,
      updated_at: now,
    };
    db.products.unshift(product);

    let initialPurchaseId = null;
    if (pay && purchaseTotal > 0) {
      const purchase = {
        id: uid('pur'),
        supplier_id: supplierId,
        items: [
          {
            product_id: product.id,
            name: product.name,
            qty: initialStock,
            cost_price: costPrice,
            sale_price: product.sale_price,
          },
        ],
        total: purchaseTotal,
        paid,
        due,
        status: due === 0 ? 'paid' : paid === 0 ? 'due' : 'partial',
        method: pay.method || 'cash',
        note: String(pay.note || `Initial stock: ${product.name}`).trim(),
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      };
      initialPurchaseId = purchase.id;
      db.purchases.unshift(purchase);
      db.stockMovements.unshift({
        id: uid('mov'),
        product_id: product.id,
        type: 'purchase',
        qty: initialStock,
        ref_id: purchase.id,
        note: purchase.note,
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      });
      if (due > 0 && supplierId) {
        const sup = db.suppliers.find((s) => s.id === supplierId);
        if (sup) sup.payable_balance += due;
      }
      if (paid > 0) {
        db.cashbook.unshift({
          id: uid('cb'),
          type: 'out',
          category: 'purchase',
          amount: paid,
          method: purchase.method,
          ref_id: purchase.id,
          note: `Purchase: ${product.name}`,
          branch_id: 'main',
          created_by: user.id,
          created_at: now,
        });
      }
    }

    if (initialStock > 0) {
      db.stockBatches = db.stockBatches || [];
      db.stockBatches.push({
        id: uid('bat'),
        product_id: product.id,
        purchase_id: initialPurchaseId,
        initial_qty: initialStock,
        remaining_qty: initialStock,
        cost_price: costPrice,
        sale_price: product.sale_price,
        created_at: now,
      });
    }

    if (product.active && product.stock <= product.min_stock) {
      syncProductStockNotification(product, now);
    }

    persist();
    return ok(enrichProduct(product), 201);
  }

  // Sales
  if (m === 'get' && path === '/sales') {
    const user = requireUser(headers);
    const q = String(params.q || '').toLowerCase();
    const page = Number(params.page || 1);
    const pageSize = Number(params.pageSize || 10);
    let list = [...db.sales];
    if (user.role === 'cashier') list = list.filter((s) => s.created_by === user.id);
    if (q) {
      list = list.filter(
        (s) =>
          s.invoice_no.toLowerCase().includes(q) ||
          (s.customer_name || '').toLowerCase().includes(q),
      );
    }
    if (params.from) list = list.filter((s) => dhakaDateStr(s.created_at) >= params.from);
    if (params.to) list = list.filter((s) => dhakaDateStr(s.created_at) <= params.to);
    list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const total = list.length;
    const start = (page - 1) * pageSize;
    return ok({
      data: list.slice(start, start + pageSize).map((s) => ({
        ...s,
        cashier_name: db.users.find((u) => u.id === s.created_by)?.name,
      })),
      total,
      page,
      pageSize,
    });
  }

  {
    const p = match(path, '/sales/:id/returns');
    if (m === 'post' && p) {
      const user = requireUser(headers);
      const sale = db.sales.find((s) => s.id === p.id);
      if (!sale) err('Not found', 404);
      if (sale.status !== 'completed') err('Only completed sales can be returned', 400);

      const validItems = (body.items || [])
        .map((ri) => {
          const orig = sale.items.find((i) => i.product_id === ri.product_id);
          if (!orig) return null;
          const qty = Math.min(Math.max(0, Math.floor(Number(ri.qty) || 0)), orig.qty);
          if (qty <= 0) return null;
          return { orig, qty };
        })
        .filter(Boolean);

      if (!validItems.length) err('Select at least one item to return', 400);

      const now = new Date().toISOString();
      let returnedSubtotal = 0;
      let returnedCost = 0;
      for (const { orig, qty } of validItems) {
        const linePart =
          orig.qty > 0 ? Math.round((orig.line_total / orig.qty) * qty) : 0;
        returnedSubtotal += linePart;

        let itemReturnedCost = 0;
        if (Array.isArray(orig.batch_allocations) && orig.batch_allocations.length) {
          let leftToAccount = qty;
          for (let bi = orig.batch_allocations.length - 1; bi >= 0 && leftToAccount > 0; bi -= 1) {
            const alloc = orig.batch_allocations[bi];
            const take = Math.min(leftToAccount, alloc.qty || 0);
            if (take <= 0) continue;
            itemReturnedCost += take * (alloc.cost_price || 0);
            if (body.restock) {
              const bat = (db.stockBatches || []).find((b) => b.id === alloc.batch_id);
              if (bat) {
                bat.remaining_qty = Math.min(
                  bat.initial_qty || bat.remaining_qty + take,
                  (bat.remaining_qty || 0) + take,
                );
              }
            }
            leftToAccount -= take;
          }
          if (leftToAccount > 0) {
            itemReturnedCost += leftToAccount * (orig.cost_price || 0);
          }
        } else {
          itemReturnedCost = (orig.cost_price || 0) * qty;
        }
        returnedCost += itemReturnedCost;

        if (body.restock) {
          const prod = db.products.find((x) => x.id === orig.product_id);
          if (prod) {
            if (!orig.batch_allocations?.length) {
              db.stockBatches = db.stockBatches || [];
              db.stockBatches.push({
                id: uid('bat'),
                product_id: prod.id,
                purchase_id: null,
                initial_qty: qty,
                remaining_qty: qty,
                cost_price: orig.cost_price || prod.cost_price,
                sale_price: prod.sale_price,
                created_at: now,
              });
            }
            syncProductFromBatches(prod);
            prod.updated_at = now;
            syncProductStockNotification(prod, now);
          }
          db.stockMovements.unshift({
            id: uid('mov'),
            product_id: orig.product_id,
            type: 'return',
            qty,
            ref_id: sale.id,
            note: `Return ${sale.invoice_no}`,
            branch_id: 'main',
            created_by: user.id,
            created_at: now,
          });
        }
      }

      const ratio = sale.subtotal > 0 ? Math.min(1, returnedSubtotal / sale.subtotal) : 0;
      const isFullReturn = validItems.every(({ orig, qty }) => qty >= orig.qty) &&
        validItems.length === sale.items.length;
      const returnedDiscount = isFullReturn
        ? sale.discount || 0
        : Math.round((sale.discount || 0) * ratio);
      const returnedVat = isFullReturn
        ? sale.vat || 0
        : Math.round((sale.vat || 0) * ratio);
      const totalCredit = isFullReturn
        ? sale.total || 0
        : Math.max(0, returnedSubtotal - returnedDiscount + returnedVat);

      // Adjust customer due first before issuing cash refund
      let dueAdjusted = 0;
      if ((sale.due_amount || 0) > 0 && sale.customer_id) {
        const cus = db.customers.find((c) => c.id === sale.customer_id);
        const targetDue = Math.min(totalCredit, sale.due_amount || 0);
        dueAdjusted = cus ? Math.min(targetDue, cus.due_balance || 0) : targetDue;
        if (cus && dueAdjusted > 0) {
          cus.due_balance = Math.max(0, cus.due_balance - dueAdjusted);
        }
        sale.due_amount = Math.max(0, (sale.due_amount || 0) - dueAdjusted);
      }

      const cashRefund = Math.max(0, totalCredit - dueAdjusted);
      const ret = {
        id: uid('ret'),
        sale_id: sale.id,
        items: validItems.map(({ orig, qty }) => ({ product_id: orig.product_id, qty })),
        refund: cashRefund,
        due_adjusted: dueAdjusted,
        total_credit: totalCredit,
        restock: !!body.restock,
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      };
      db.returns.unshift(ret);
      sale.status = 'returned';
      sale.returned_amount = (sale.returned_amount || 0) + totalCredit;
      sale.returned_subtotal = (sale.returned_subtotal || 0) + returnedSubtotal;
      sale.returned_discount = (sale.returned_discount || 0) + returnedDiscount;
      sale.returned_vat = (sale.returned_vat || 0) + returnedVat;
      sale.returned_cost = (sale.returned_cost || 0) + returnedCost;

      if (cashRefund > 0) {
        db.cashbook.unshift({
          id: uid('cb'),
          type: 'out',
          category: 'return',
          amount: cashRefund,
          method: 'cash',
          ref_id: ret.id,
          note: `Return ${sale.invoice_no}`,
          branch_id: 'main',
          created_by: user.id,
          created_at: now,
        });
      }
      persist();
      return ok(ret, 201);
    }
  }

  {
    const p = match(path, '/sales/:id');
    if (m === 'get' && p) {
      const user = requireUser(headers);
      const sale = db.sales.find((s) => s.id === p.id);
      if (!sale) err('Not found', 404);
      if (user.role === 'cashier' && sale.created_by !== user.id) err('Forbidden', 403);
      return ok({
        ...sale,
        cashier_name: db.users.find((u) => u.id === sale.created_by)?.name,
        shop: db.settings,
      });
    }
  }

  if (m === 'post' && path === '/sales') {
    const user = requireUser(headers);
    const dueAmount = Number(body.due_amount) || 0;
    if (dueAmount > 0 && !body.customer_id) err('Customer is required for due sales', 400);
    for (const item of body.items || []) {
      const prod = db.products.find((x) => x.id === item.product_id);
      if (!prod) err('Product not found', 404);
      if (prod.stock <= 0) err(`${prod.name} is out of stock`, 400);
      if (prod.stock < item.qty) err(`Insufficient stock for ${prod.name}`, 400);
    }
    const now = new Date().toISOString();
    const saleItems = [];
    for (const item of body.items || []) {
      const prod = db.products.find((x) => x.id === item.product_id);
      if (!prod) {
        saleItems.push(item);
        continue;
      }
      const openBatches = getProductBatches(prod.id);
      const fifo = allocateFifo(openBatches, item.qty, prod.cost_price, prod.sale_price);
      for (const alloc of fifo.allocations) {
        const bat = (db.stockBatches || []).find((b) => b.id === alloc.batch_id);
        if (bat) bat.remaining_qty = Math.max(0, bat.remaining_qty - alloc.qty);
      }
      if (!openBatches.length) {
        prod.stock = Math.max(0, prod.stock - item.qty);
      } else {
        syncProductFromBatches(prod);
      }
      prod.updated_at = now;
      syncProductStockNotification(prod, now);

      saleItems.push({
        ...item,
        cost_price: fifo.avgCost,
        total_cost: fifo.totalCost,
        batch_allocations: fifo.allocations,
      });

      db.stockMovements.unshift({
        id: uid('mov'),
        product_id: item.product_id,
        type: 'sale',
        qty: -item.qty,
        ref_id: null, // updated below after sale id exists
        note: 'Sale',
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      });
    }
    const sale = {
      id: uid('sale'),
      invoice_no: `INV-${1000 + db.sales.length + 1}`,
      items: saleItems,
      subtotal: body.subtotal,
      discount: body.discount || 0,
      vat: body.vat || 0,
      vat_enabled: !!body.vat_enabled,
      total: body.total,
      payments: body.payments || [],
      paid_amount: body.paid_amount || 0,
      due_amount: dueAmount,
      customer_id: body.customer_id || null,
      customer_name: body.customer_name || null,
      status: 'completed',
      branch_id: 'main',
      created_by: user.id,
      created_at: now,
    };
    for (let mi = 0; mi < saleItems.length && mi < db.stockMovements.length; mi += 1) {
      if (db.stockMovements[mi].ref_id === null) db.stockMovements[mi].ref_id = sale.id;
    }
    pushNotification({
      type: 'sale',
      severity: 'success',
      title: 'New Sale Completed',
      message: `${sale.invoice_no} — ${formatBdtShort(sale.total)}${sale.customer_name ? ` · ${sale.customer_name}` : ''}`,
      ref_id: sale.id,
      link: '/sales',
      created_by: user.id,
      created_at: now,
    });
    if (dueAmount > 0 && body.customer_id) {
      const cus = db.customers.find((c) => c.id === body.customer_id);
      if (cus) cus.due_balance += dueAmount;
    }
    for (const pay of sale.payments) {
      if (pay.method !== 'due' && pay.amount > 0) {
        db.cashbook.unshift({
          id: uid('cb'),
          type: 'in',
          category: 'sale',
          amount: pay.amount,
          method: pay.method,
          ref_id: sale.id,
          note: `Sale ${sale.invoice_no}`,
          branch_id: 'main',
          created_by: user.id,
          created_at: now,
        });
      }
    }
    db.sales.unshift(sale);
    persist();
    return ok({ ...sale, cashier_name: user.name, shop: db.settings }, 201);
  }

  // Held bills
  if (m === 'get' && path === '/pos/held') {
    const user = requireUser(headers);
    return ok(db.heldBills.filter((h) => h.created_by === user.id));
  }
  if (m === 'post' && path === '/pos/held') {
    const user = requireUser(headers);
    const held = {
      id: uid('hold'),
      ...body,
      created_by: user.id,
      created_at: new Date().toISOString(),
      branch_id: 'main',
    };
    db.heldBills.unshift(held);
    persist();
    return ok(held, 201);
  }
  {
    const p = match(path, '/pos/held/:id');
    if (m === 'delete' && p) {
      const user = requireUser(headers);
      db.heldBills = db.heldBills.filter((h) => !(h.id === p.id && h.created_by === user.id));
      persist();
      return ok({ ok: true });
    }
  }

  // Inventory / purchases
  if (m === 'get' && path === '/inventory/movements') {
    requireUser(headers);
    const page = Number(params.page || 1);
    const pageSize = Number(params.pageSize || 10);
    const q = String(params.q || '').toLowerCase().trim();
    const type = String(params.type || '').trim();
    const from = params.from || '';
    const to = params.to || '';

    let list = [...db.stockMovements]
      .map((mov) => ({
        ...mov,
        product_name: db.products.find((p) => p.id === mov.product_id)?.name || '',
      }))
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

    if (type) list = list.filter((m) => m.type === type);
    if (from || to) list = list.filter((m) => inRange(m.created_at, from, to));
    if (q) {
      list = list.filter(
        (m) =>
          m.product_name.toLowerCase().includes(q) ||
          m.type.toLowerCase().includes(q) ||
          String(m.note || '')
            .toLowerCase()
            .includes(q),
      );
    }

    const total = list.length;
    const start = (page - 1) * pageSize;
    return ok({
      data: list.slice(start, start + pageSize),
      total,
      page,
      pageSize,
    });
  }
  if (m === 'get' && path === '/purchases') {
    requireUser(headers);
    return ok(
      [...db.purchases]
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .map((p) => ({
          ...p,
          supplier_name: db.suppliers.find((s) => s.id === p.supplier_id)?.name,
        })),
    );
  }
  if (m === 'post' && path === '/purchases') {
    const user = requireUser(headers);
    const now = new Date().toISOString();
    const items = (body.items || []).filter((i) => Number(i.qty) > 0);
    if (!items.length) err('At least one purchase item is required', 400);
    const total = items.reduce((s, i) => s + Number(i.qty) * Number(i.cost_price), 0);
    let paid = Math.min(total, Math.max(0, Number(body.paid) || 0));
    if (body.status === 'paid') paid = total;
    if (body.status === 'due') paid = 0;
    const due = Math.max(0, total - paid);
    if (due > 0 && !body.supplier_id) err('Supplier is required for due purchases', 400);

    const purchase = {
      id: uid('pur'),
      supplier_id: body.supplier_id || null,
      items,
      total,
      paid,
      due,
      status: due === 0 ? 'paid' : paid === 0 ? 'due' : 'partial',
      method: body.method || 'cash',
      note: String(body.note || '').trim(),
      branch_id: 'main',
      created_by: user.id,
      created_at: now,
    };
    for (const item of purchase.items) {
      const prod = db.products.find((x) => x.id === item.product_id);
      if (prod) {
        const qtyNum = Number(item.qty) || 0;
        const itemCost = Number(item.cost_price) || prod.cost_price;
        const itemSale =
          item.sale_price != null && Number(item.sale_price) > 0
            ? Number(item.sale_price)
            : prod.sale_price;
        const applyToOld =
          item.apply_sale_price_to_old !== false && body.apply_sale_price_to_old !== false;

        db.stockBatches = db.stockBatches || [];
        if (applyToOld && itemSale > 0) {
          db.stockBatches.forEach((b) => {
            if (b.product_id === prod.id && (b.remaining_qty || 0) > 0) {
              b.sale_price = itemSale;
            }
          });
        }
        db.stockBatches.push({
          id: uid('bat'),
          product_id: prod.id,
          purchase_id: purchase.id,
          initial_qty: qtyNum,
          remaining_qty: qtyNum,
          cost_price: itemCost,
          sale_price: itemSale,
          created_at: now,
        });
        if (purchase.supplier_id && !prod.supplier_id) prod.supplier_id = purchase.supplier_id;
        syncProductFromBatches(prod);
        prod.updated_at = now;
        syncProductStockNotification(prod, now);
      }
      db.stockMovements.unshift({
        id: uid('mov'),
        product_id: item.product_id,
        type: 'purchase',
        qty: Number(item.qty),
        ref_id: purchase.id,
        note: purchase.note || 'Purchase',
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      });
    }
    if (purchase.due > 0 && purchase.supplier_id) {
      const sup = db.suppliers.find((s) => s.id === purchase.supplier_id);
      if (sup) sup.payable_balance += purchase.due;
    }
    if (purchase.paid > 0) {
      db.cashbook.unshift({
        id: uid('cb'),
        type: 'out',
        category: 'purchase',
        amount: purchase.paid,
        method: purchase.method,
        ref_id: purchase.id,
        note: purchase.note || `Purchase: ${items.map((i) => i.name).join(', ')}`,
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      });
    }
    db.purchases.unshift(purchase);
    persist();
    return ok(purchase, 201);
  }

  // Customers
  if (m === 'get' && path === '/customers') {
    requireUser(headers);
    const q = String(params.q || '').toLowerCase();
    let list = [...db.customers];
    if (q) {
      list = list.filter(
        (c) =>
          (c.code || '').toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.mobile.includes(q),
      );
    }
    return ok(list);
  }
  if (m === 'post' && path === '/customers') {
    const user = requireUser(headers);
    const maxCode = db.customers.reduce((max, c) => {
      const matchCode = /^CS-(\d+)$/i.exec(String(c.code || ''));
      return matchCode ? Math.max(max, Number(matchCode[1])) : max;
    }, 1000);
    const customer = {
      id: uid('cus'),
      code: `CS-${maxCode + 1}`,
      name: body.name,
      mobile: body.mobile,
      address: body.address || '',
      due_balance: 0,
      branch_id: 'main',
      created_at: new Date().toISOString(),
      created_by: user.id,
    };
    db.customers.unshift(customer);
    persist();
    return ok(customer, 201);
  }
  {
    const p = match(path, '/customers/:id/payments');
    if (m === 'post' && p) {
      const user = requireUser(headers);
      const customer = db.customers.find((c) => c.id === p.id);
      if (!customer) err('Not found', 404);
      const amount = Number(body.amount) || 0;
      const now = new Date().toISOString();
      customer.due_balance = Math.max(0, customer.due_balance - amount);
      const payment = {
        id: uid('pay'),
        customer_id: customer.id,
        amount,
        method: body.method || 'cash',
        note: body.note || 'Due collection',
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      };
      db.payments.unshift(payment);
      db.cashbook.unshift({
        id: uid('cb'),
        type: 'in',
        category: 'due_collection',
        amount,
        method: payment.method,
        ref_id: payment.id,
        note: `${customer.name} due collection`,
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      });
      persist();
      return ok(payment, 201);
    }
  }
  {
    const p = match(path, '/customers/:id');
    if (m === 'get' && p) {
      requireUser(headers);
      const customer = db.customers.find((c) => c.id === p.id);
      if (!customer) err('Not found', 404);
      return ok({
        ...customer,
        sales: db.sales
          .filter((s) => s.customer_id === customer.id)
          .sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
        payments: db.payments
          .filter((x) => x.customer_id === customer.id)
          .sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
      });
    }
    if (m === 'put' && p) {
      requireUser(headers);
      const idx = db.customers.findIndex((c) => c.id === p.id);
      if (idx < 0) err('Not found', 404);
      db.customers[idx] = { ...db.customers[idx], ...body, id: p.id };
      persist();
      return ok(db.customers[idx]);
    }
  }

  // Suppliers
  const supplierStats = (supplier) => {
    const purchases = db.purchases.filter((p) => p.supplier_id === supplier.id);
    const directPayments = (db.supplierPayments || []).filter(
      (p) => p.supplier_id === supplier.id,
    );
    const total_purchased = purchases.reduce((s, p) => s + (p.total || 0), 0);
    const total_paid =
      purchases.reduce((s, p) => s + (p.paid || 0), 0) +
      directPayments.reduce((s, p) => s + (p.amount || 0), 0);
    return {
      ...supplier,
      purchases_count: purchases.length,
      total_purchased,
      total_paid,
    };
  };

  if (m === 'get' && path === '/suppliers') {
    requireUser(headers);
    const q = String(params.q || '').toLowerCase();
    let list = db.suppliers.map(supplierStats);
    if (q) {
      list = list.filter(
        (s) =>
          (s.code || '').toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.mobile.includes(q),
      );
    }
    return ok(list);
  }
  {
    const p = match(path, '/suppliers/:id');
    if (m === 'get' && p) {
      requireUser(headers);
      const supplier = db.suppliers.find((s) => s.id === p.id);
      if (!supplier) err('Not found', 404);
      const purchases = db.purchases
        .filter((x) => x.supplier_id === supplier.id)
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
      const payments = (db.supplierPayments || [])
        .filter((x) => x.supplier_id === supplier.id)
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
      return ok({
        ...supplierStats(supplier),
        purchases,
        payments,
      });
    }
  }
  if (m === 'post' && path === '/suppliers') {
    const user = requireUser(headers);
    const maxCode = db.suppliers.reduce((max, s) => {
      const matchCode = /^SUP-(\d+)$/i.exec(String(s.code || ''));
      return matchCode ? Math.max(max, Number(matchCode[1])) : max;
    }, 1000);
    const supplier = {
      id: uid('sup'),
      code: `SUP-${maxCode + 1}`,
      name: body.name,
      mobile: body.mobile,
      address: body.address || '',
      payable_balance: 0,
      branch_id: 'main',
      created_at: new Date().toISOString(),
      created_by: user.id,
    };
    db.suppliers.unshift(supplier);
    persist();
    return ok(supplier, 201);
  }
  {
    const p = match(path, '/suppliers/:id/payments');
    if (m === 'post' && p) {
      const user = requireUser(headers);
      const supplier = db.suppliers.find((s) => s.id === p.id);
      if (!supplier) err('Not found', 404);
      const amount = Number(body.amount) || 0;
      if (amount <= 0) err('Amount must be greater than 0', 400);
      const now = new Date().toISOString();
      supplier.payable_balance = Math.max(0, supplier.payable_balance - amount);
      const payment = {
        id: uid('spay'),
        supplier_id: supplier.id,
        amount,
        method: body.method || 'cash',
        note: String(body.note || 'Payable payment').trim(),
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      };
      db.supplierPayments = db.supplierPayments || [];
      db.supplierPayments.unshift(payment);
      db.cashbook.unshift({
        id: uid('cb'),
        type: 'out',
        category: 'supplier_payment',
        amount,
        method: payment.method,
        ref_id: payment.id,
        note: `${supplier.name} — ${payment.note}`,
        branch_id: 'main',
        created_by: user.id,
        created_at: now,
      });
      persist();
      return ok(payment, 201);
    }
  }

  // Expenses / cashbook
  if (m === 'get' && path === '/expenses') {
    requireUser(headers);
    const userNames = Object.fromEntries(db.users.map((u) => [u.id, u.name]));
    const q = String(params.q || '').trim().toLowerCase();
    const category = String(params.category || '').trim();
    const method = String(params.method || '').trim();
    const from = String(params.from || '').trim();
    const to = String(params.to || '').trim();

    let list = db.expenses.map((e) => ({
      ...e,
      method: e.method || 'cash',
      expense_date: expDate(e),
      reference: e.reference || '',
      created_by_name: userNames[e.created_by] || '—',
    }));

    if (q) {
      list = list.filter(
        (e) =>
          e.category.toLowerCase().includes(q) ||
          (e.note || '').toLowerCase().includes(q) ||
          (e.reference || '').toLowerCase().includes(q),
      );
    }
    if (category) list = list.filter((e) => e.category === category);
    if (method) list = list.filter((e) => e.method === method);
    if (from) list = list.filter((e) => e.expense_date >= from);
    if (to) list = list.filter((e) => e.expense_date <= to);

    list.sort((a, b) => {
      if (a.expense_date !== b.expense_date) return a.expense_date < b.expense_date ? 1 : -1;
      return a.created_at < b.created_at ? 1 : -1;
    });
    return ok(list);
  }
  if (m === 'post' && path === '/expenses') {
    const user = requireUser(headers);
    const now = new Date().toISOString();
    const category = String(body.category || '').trim();
    const amount = Number(body.amount) || 0;
    if (!category || amount <= 0) err('Category and positive amount are required', 400);
    const expense = {
      id: uid('exp'),
      category,
      amount,
      method: body.method || 'cash',
      expense_date: body.expense_date || todayDhaka(),
      reference: String(body.reference || '').trim(),
      note: String(body.note || '').trim(),
      monthly_expense_id: body.monthly_expense_id || null,
      billing_month: body.monthly_expense_id
        ? String(body.billing_month || (body.expense_date || todayDhaka()).slice(0, 7))
        : null,
      branch_id: 'main',
      created_by: user.id,
      created_at: now,
    };
    db.expenses.unshift(expense);
    db.cashbook.unshift({
      id: uid('cb'),
      type: 'out',
      category: 'expense',
      amount: expense.amount,
      method: expense.method,
      ref_id: expense.id,
      note: expense.note || expense.category,
      branch_id: 'main',
      created_by: user.id,
      created_at: dhakaTimestampForDay(expense.expense_date, now),
    });
    persist();
    return ok(expense, 201);
  }
  {
    const p = match(path, '/expenses/:id');
    if (m === 'put' && p) {
      requireUser(headers);
      const idx = db.expenses.findIndex((e) => e.id === p.id);
      if (idx < 0) err('Not found', 404);
      const category = String(body.category ?? db.expenses[idx].category).trim();
      const amount = Number(body.amount ?? db.expenses[idx].amount) || 0;
      if (!category || amount <= 0) err('Category and positive amount are required', 400);
      const updated = {
        ...db.expenses[idx],
        category,
        amount,
        method: body.method ?? db.expenses[idx].method ?? 'cash',
        expense_date: body.expense_date ?? expDate(db.expenses[idx]),
        reference: body.reference !== undefined ? String(body.reference || '').trim() : db.expenses[idx].reference || '',
        note: body.note !== undefined ? String(body.note || '').trim() : db.expenses[idx].note || '',
        monthly_expense_id:
          body.monthly_expense_id !== undefined
            ? body.monthly_expense_id || null
            : db.expenses[idx].monthly_expense_id || null,
        billing_month:
          body.billing_month !== undefined
            ? body.billing_month || null
            : db.expenses[idx].billing_month || null,
        updated_at: new Date().toISOString(),
      };
      db.expenses[idx] = updated;
      const cbIdx = db.cashbook.findIndex((c) => c.ref_id === p.id && c.category === 'expense');
      if (cbIdx >= 0) {
        const existingCb = db.cashbook[cbIdx];
        const nextCreatedAt =
          updated.expense_date !== dhakaDateStr(existingCb.created_at)
            ? dhakaTimestampForDay(updated.expense_date, existingCb.created_at)
            : existingCb.created_at;
        db.cashbook[cbIdx] = {
          ...existingCb,
          amount: updated.amount,
          method: updated.method,
          note: updated.note || updated.category,
          created_at: nextCreatedAt,
        };
      }
      persist();
      return ok(updated);
    }
    if (m === 'delete' && p) {
      requireUser(headers);
      const idx = db.expenses.findIndex((e) => e.id === p.id);
      if (idx < 0) err('Not found', 404);
      db.expenses.splice(idx, 1);
      db.cashbook = db.cashbook.filter((c) => !(c.ref_id === p.id && c.category === 'expense'));
      persist();
      return ok({ ok: true });
    }
  }
  // Monthly recurring expense templates
  if (m === 'get' && path === '/monthly-expenses') {
    requireUser(headers);
    const month = String(params.month || todayDhaka().slice(0, 7)).trim();
    db.monthlyExpenses = db.monthlyExpenses || [];
    const list = db.monthlyExpenses.map((item) => {
      const matched = db.expenses.filter(
        (e) =>
          e.monthly_expense_id === item.id &&
          (e.billing_month || expDate(e).slice(0, 7)) === month,
      );
      matched.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
      const month_paid_amount = matched.reduce((s, e) => s + (e.amount || 0), 0);
      return {
        ...item,
        due_day: Math.min(31, Math.max(1, Number(item.due_day) || 1)),
        active: item.active !== false,
        month,
        is_paid_for_month: matched.length > 0,
        month_paid_count: matched.length,
        month_paid_amount,
        last_recorded_expense: matched[0] || null,
      };
    });
    list.sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      if (a.due_day !== b.due_day) return a.due_day - b.due_day;
      return (a.created_at || '') < (b.created_at || '') ? 1 : -1;
    });
    return ok(list);
  }
  if (m === 'post' && path === '/monthly-expenses') {
    const user = requireUser(headers);
    db.monthlyExpenses = db.monthlyExpenses || [];
    const now = new Date().toISOString();
    const title = String(body.title || '').trim();
    const category = String(body.category || '').trim();
    const amount = Number(body.amount) || 0;
    if (!title || !category || amount <= 0) {
      err('Title, category and positive amount are required', 400);
    }
    const dueDayRaw = Number(body.due_day);
    const due_day = Number.isFinite(dueDayRaw) ? Math.min(31, Math.max(1, Math.round(dueDayRaw))) : 1;
    const item = {
      id: uid('mexp'),
      title,
      category,
      amount,
      method: body.method || 'cash',
      due_day,
      reference: String(body.reference || '').trim(),
      note: String(body.note || '').trim(),
      active: body.active !== false,
      branch_id: 'main',
      created_by: user.id,
      created_at: now,
    };
    db.monthlyExpenses.unshift(item);
    persist();
    return ok(item, 201);
  }
  {
    const p = match(path, '/monthly-expenses/:id');
    if (m === 'get' && p) {
      requireUser(headers);
      db.monthlyExpenses = db.monthlyExpenses || [];
      const item = db.monthlyExpenses.find((x) => x.id === p.id);
      if (!item) err('Not found', 404);
      const userNames = Object.fromEntries(db.users.map((u) => [u.id, u.name]));
      const history = db.expenses
        .filter((e) => e.monthly_expense_id === item.id)
        .map((e) => ({
          ...e,
          method: e.method || 'cash',
          expense_date: expDate(e),
          billing_month: e.billing_month || expDate(e).slice(0, 7),
          created_by_name: userNames[e.created_by] || '—',
        }))
        .sort((a, b) => {
          if (a.expense_date !== b.expense_date) return a.expense_date < b.expense_date ? 1 : -1;
          return a.created_at < b.created_at ? 1 : -1;
        });

      const curMonth = todayDhaka().slice(0, 7);
      const [curYear, curMon] = curMonth.split('-').map(Number);
      const months = [];
      for (let i = 0; i < 12; i += 1) {
        const d = new Date(Date.UTC(curYear, curMon - 1 - i, 1));
        const monthKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
        const entries = history.filter((e) => e.billing_month === monthKey);
        const paid_amount = entries.reduce((s, e) => s + (e.amount || 0), 0);
        months.push({
          month: monthKey,
          is_current: i === 0,
          paid: entries.length > 0,
          paid_amount,
          count: entries.length,
          last_entry: entries[0] || null,
        });
      }

      const total_paid = history.reduce((s, e) => s + (e.amount || 0), 0);
      const months_paid_count = months.filter((r) => r.paid).length;
      return ok({
        ...item,
        due_day: Math.min(31, Math.max(1, Number(item.due_day) || 1)),
        active: item.active !== false,
        total_paid,
        months_paid_count,
        last_paid_date: history[0]?.expense_date || null,
        months,
        history,
      });
    }
    if (m === 'put' && p) {
      requireUser(headers);
      db.monthlyExpenses = db.monthlyExpenses || [];
      const idx = db.monthlyExpenses.findIndex((x) => x.id === p.id);
      if (idx < 0) err('Not found', 404);
      const prev = db.monthlyExpenses[idx];
      const title = String(body.title ?? prev.title).trim();
      const category = String(body.category ?? prev.category).trim();
      const amount = Number(body.amount ?? prev.amount) || 0;
      if (!title || !category || amount <= 0) {
        err('Title, category and positive amount are required', 400);
      }
      const dueDayRaw = body.due_day !== undefined ? Number(body.due_day) : prev.due_day;
      const due_day = Number.isFinite(dueDayRaw) ? Math.min(31, Math.max(1, Math.round(dueDayRaw))) : 1;
      const updated = {
        ...prev,
        title,
        category,
        amount,
        method: body.method ?? prev.method ?? 'cash',
        due_day,
        reference: body.reference !== undefined ? String(body.reference || '').trim() : prev.reference || '',
        note: body.note !== undefined ? String(body.note || '').trim() : prev.note || '',
        active: body.active !== undefined ? Boolean(body.active) : prev.active !== false,
        updated_at: new Date().toISOString(),
      };
      db.monthlyExpenses[idx] = updated;
      persist();
      return ok(updated);
    }
    if (m === 'delete' && p) {
      requireUser(headers);
      db.monthlyExpenses = db.monthlyExpenses || [];
      const idx = db.monthlyExpenses.findIndex((x) => x.id === p.id);
      if (idx < 0) err('Not found', 404);
      db.monthlyExpenses.splice(idx, 1);
      persist();
      return ok({ ok: true });
    }
  }
  if (m === 'get' && path === '/cashbook') {
    requireUser(headers);
    let list = [...db.cashbook];
    if (params.from) list = list.filter((c) => dhakaDateStr(c.created_at) >= params.from);
    if (params.to) list = list.filter((c) => dhakaDateStr(c.created_at) <= params.to);
    list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const balance = list.reduce((s, e) => s + (e.type === 'in' ? e.amount : -e.amount), 0);
    return ok({ entries: list, balance });
  }

  // Reports
  if (m === 'get' && path === '/reports') {
    requireUser(headers);
    const type = params.type || 'daily_sales';
    const from = params.from;
    const to = params.to;
    const sales = db.sales.filter(
      (s) => effectiveSale(s).active && inRange(s.created_at, from, to),
    );
    if (type === 'daily_sales' || type === 'monthly_sales') {
      const map = {};
      sales.forEach((s) => {
        const eff = effectiveSale(s);
        const day = dhakaDateStr(s.created_at);
        const key = type === 'monthly_sales' ? day.slice(0, 7) : day;
        map[key] = map[key] || { period: key, sales: 0, count: 0, profit: 0 };
        map[key].sales += eff.total;
        map[key].count += 1;
        map[key].profit += eff.profit;
      });
      return ok({
        type,
        rows: Object.values(map).sort((a, b) => (a.period > b.period ? 1 : -1)),
      });
    }
    if (type === 'profit_loss') {
      const netRevenue = sales.reduce((s, x) => s + effectiveSale(x).netRevenue, 0);
      const vatCollected = sales.reduce((s, x) => s + effectiveSale(x).vat, 0);
      const grossSales = sales.reduce((s, x) => s + effectiveSale(x).total, 0);
      const cost = sales.reduce((s, x) => s + effectiveSale(x).cost, 0);
      const expense = db.expenses
        .filter((e) => inRange(expDate(e), from, to))
        .reduce((s, e) => s + e.amount, 0);
      return ok({
        type,
        rows: [
          { label: 'Net Sales Revenue (excl. VAT)', amount: netRevenue },
          { label: 'VAT Collected', amount: vatCollected },
          { label: 'Gross Sales (incl. VAT)', amount: grossSales },
          { label: 'COGS', amount: cost },
          { label: 'Gross profit', amount: netRevenue - cost },
          { label: 'Expenses', amount: expense },
          { label: 'Net profit', amount: netRevenue - cost - expense },
        ],
      });
    }
    if (type === 'stock') {
      return ok({
        type,
        rows: db.products.map((p) => {
          const open = getProductBatches(p.id);
          const cost_value = getProductStockValue(p);
          const sale_value = open.length
            ? open.reduce((s, b) => s + b.remaining_qty * (b.sale_price ?? p.sale_price), 0)
            : p.stock * p.sale_price;
          return {
            name: p.name,
            stock: p.stock,
            min_stock: p.min_stock,
            cost_value,
            sale_value,
          };
        }),
      });
    }
    if (type === 'due') {
      return ok({
        type,
        rows: db.customers
          .filter((c) => c.due_balance > 0)
          .map((c) => ({ name: c.name, mobile: c.mobile, due: c.due_balance })),
      });
    }
    if (type === 'top_products') {
      const tally = {};
      sales.forEach((sale) => {
        const eff = effectiveSale(sale);
        sale.items.forEach((item) => {
          const netQty = Math.max(0, item.qty - (eff.returnedQtyByProduct[item.product_id] || 0));
          if (netQty <= 0) return;
          const unitEff = item.qty > 0 ? item.line_total / item.qty : item.unit_price;
          tally[item.product_id] = tally[item.product_id] || {
            name: item.name,
            qty: 0,
            revenue: 0,
          };
          tally[item.product_id].qty += netQty;
          tally[item.product_id].revenue += Math.round(unitEff * netQty);
        });
      });
      return ok({ type, rows: Object.values(tally).sort((a, b) => b.qty - a.qty) });
    }
    if (type === 'cashier_wise') {
      const map = {};
      sales.forEach((s) => {
        const eff = effectiveSale(s);
        map[s.created_by] = map[s.created_by] || {
          cashier: db.users.find((u) => u.id === s.created_by)?.name || s.created_by,
          count: 0,
          total: 0,
        };
        map[s.created_by].count += 1;
        map[s.created_by].total += eff.total;
      });
      return ok({ type, rows: Object.values(map) });
    }
    return ok({ type, rows: [] });
  }

  // Settings / users
  if (m === 'get' && path === '/settings') {
    requireUser(headers);
    return ok({
      daily_target: 250000,
      weekly_target: 2100000,
      ...db.settings,
    });
  }
  if (m === 'put' && path === '/settings') {
    const user = requireUser(headers);
    if (user.role !== 'admin') err('Forbidden', 403);
    db.settings = { ...db.settings, ...body, branch_id: 'main' };
    persist();
    return ok(db.settings);
  }
  if (m === 'get' && path === '/users') {
    const user = requireUser(headers);
    if (user.role !== 'admin') err('Forbidden', 403);
    return ok(db.users.map(publicUser));
  }
  if (m === 'post' && path === '/users') {
    const actor = requireUser(headers);
    if (actor.role !== 'admin') err('Forbidden', 403);
    const user = {
      id: uid('usr'),
      name: body.name,
      email: body.email,
      password: body.password || 'changeme',
      role: body.role || 'cashier',
      active: true,
      branch_id: 'main',
      created_at: new Date().toISOString(),
      created_by: actor.id,
    };
    db.users.push(user);
    persist();
    return ok(publicUser(user), 201);
  }
  {
    const p = match(path, '/users/:id');
    if (m === 'put' && p) {
      const actor = requireUser(headers);
      if (actor.role !== 'admin') err('Forbidden', 403);
      const idx = db.users.findIndex((u) => u.id === p.id);
      if (idx < 0) err('Not found', 404);
      db.users[idx] = {
        ...db.users[idx],
        name: body.name ?? db.users[idx].name,
        email: body.email ?? db.users[idx].email,
        role: body.role ?? db.users[idx].role,
        active: body.active ?? db.users[idx].active,
        ...(body.password ? { password: body.password } : {}),
      };
      persist();
      return ok(publicUser(db.users[idx]));
    }
  }

  // Notifications
  const visibleNotifications = (user) => {
    const all = db.notifications || [];
    if (user.role === 'cashier') {
      return all.filter((n) => n.type === 'stock' || n.created_by === user.id);
    }
    return all;
  };

  if (m === 'get' && path === '/notifications') {
    const user = requireUser(headers);
    const visible = [...visibleNotifications(user)].sort((a, b) =>
      a.created_at < b.created_at ? 1 : -1,
    );
    const stats = {
      total: visible.length,
      unread: visible.filter((n) => !n.read).length,
      stock: visible.filter((n) => n.type === 'stock').length,
      sale: visible.filter((n) => n.type === 'sale').length,
    };

    const typeFilter = String(params.type || '').trim();
    const q = String(params.q || '').trim().toLowerCase();
    let list = visible;
    if (typeFilter === 'unread') list = list.filter((n) => !n.read);
    else if (typeFilter === 'stock' || typeFilter === 'sale') {
      list = list.filter((n) => n.type === typeFilter);
    }
    if (q) {
      list = list.filter(
        (n) =>
          (n.title || '').toLowerCase().includes(q) ||
          (n.message || '').toLowerCase().includes(q),
      );
    }
    return ok({
      data: list,
      unread_count: stats.unread,
      stats,
    });
  }
  if (m === 'put' && path === '/notifications/read-all') {
    const user = requireUser(headers);
    const ids = new Set(visibleNotifications(user).map((n) => n.id));
    (db.notifications || []).forEach((n) => {
      if (ids.has(n.id)) n.read = true;
    });
    persist();
    return ok({ ok: true });
  }
  {
    const p = match(path, '/notifications/:id/read');
    if (m === 'put' && p) {
      requireUser(headers);
      const ntf = (db.notifications || []).find((n) => n.id === p.id);
      if (!ntf) err('Not found', 404);
      ntf.read = true;
      persist();
      return ok(ntf);
    }
  }
  {
    const p = match(path, '/notifications/:id');
    if (m === 'delete' && p) {
      requireUser(headers);
      db.notifications = (db.notifications || []).filter((n) => n.id !== p.id);
      persist();
      return ok({ ok: true });
    }
  }
  if (m === 'delete' && path === '/notifications') {
    const user = requireUser(headers);
    const ids = new Set(visibleNotifications(user).map((n) => n.id));
    const clearAll = params.all === 'true';
    db.notifications = (db.notifications || []).filter((n) => {
      if (!ids.has(n.id)) return true;
      return clearAll ? false : !n.read;
    });
    persist();
    return ok({ ok: true });
  }

  err(`No local route for ${method.toUpperCase()} ${path}`, 404);
}
