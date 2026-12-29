import { create } from 'zustand';
import { allocateFifo } from '@/lib/fifo';

function computeItemLine(item) {
  const batches = item.batches || [];
  const fifo = batches.length
    ? allocateFifo(batches, item.qty, item.cost_price, item.unit_price)
    : null;
  const base = fifo ? fifo.totalGross : item.unit_price * item.qty;
  const line_total = Math.max(0, base - (item.discount || 0));
  const total_cost = fifo ? fifo.totalCost : (item.cost_price || 0) * item.qty;
  const cost_price = fifo ? fifo.avgCost : item.cost_price;
  const unit_price = fifo ? fifo.avgPrice : item.unit_price;
  return { line_total, total_cost, cost_price, unit_price };
}

export const useCartStore = create((set, get) => ({
  items: [],
  billDiscount: 0,
  vatEnabled: true,
  customer: null,
  payments: [{ method: 'cash', amount: 0 }],
  splitMode: false,
  heldLocal: [],

  addProduct: (product, qty = 1) => {
    const available = Math.max(0, Number(product.stock) || 0);
    if (available <= 0) return { ok: false, reason: 'out_of_stock' };

    const batches = Array.isArray(product.batches) ? product.batches : [];
    const items = [...get().items];
    const idx = items.findIndex((i) => i.product_id === product.id);
    if (idx >= 0) {
      if (items[idx].qty >= available) {
        return { ok: false, reason: 'max_stock' };
      }
      const nextQty = Math.min(available, items[idx].qty + qty);
      items[idx] = { ...items[idx], qty: nextQty, max_stock: available, batches };
    } else {
      items.unshift({
        product_id: product.id,
        name: product.name,
        unit: product.unit,
        unit_price: product.sale_price,
        cost_price: product.cost_price,
        max_stock: available,
        batches,
        qty: Math.min(available, qty),
        discount: 0,
      });
    }
    set({ items });
    return { ok: true };
  },

  setQty: (productId, qty) => {
    const raw = Math.max(0, Math.floor(Number(qty) || 0));
    set({
      items: get()
        .items.map((i) => {
          if (i.product_id !== productId) return i;
          const clamped = i.max_stock != null ? Math.min(raw, i.max_stock) : raw;
          return { ...i, qty: clamped };
        })
        .filter((i) => i.qty > 0),
    });
  },

  bumpQty: (productId, delta) => {
    const item = get().items.find((i) => i.product_id === productId);
    if (!item) return;
    if (delta > 0 && item.max_stock != null && item.qty >= item.max_stock) return;
    get().setQty(productId, item.qty + delta);
  },

  setLineDiscount: (productId, discount) => {
    set({
      items: get().items.map((i) =>
        i.product_id === productId ? { ...i, discount: Math.max(0, Number(discount) || 0) } : i,
      ),
    });
  },

  /** Bill discount as percent (0–100). */
  setBillDiscount: (billDiscount) =>
    set({ billDiscount: Math.min(100, Math.max(0, Number(billDiscount) || 0)) }),
  setVatEnabled: (vatEnabled) => set({ vatEnabled }),
  setCustomer: (customer) => set({ customer }),
  setSplitMode: (splitMode) => set({ splitMode }),
  setPayments: (payments) => set({ payments }),

  clear: () =>
    set({
      items: [],
      billDiscount: 0,
      vatEnabled: true,
      customer: null,
      payments: [{ method: 'cash', amount: 0 }],
      splitMode: false,
    }),

  holdBill: (label) => {
    const snap = {
      id: `local_${Date.now()}`,
      label: label || `হোল্ড ${get().heldLocal.length + 1}`,
      items: get().items,
      billDiscount: get().billDiscount,
      vatEnabled: get().vatEnabled,
      customer: get().customer,
      created_at: new Date().toISOString(),
    };
    set({ heldLocal: [snap, ...get().heldLocal] });
    get().clear();
    return snap;
  },

  resumeBill: (id) => {
    const bill = get().heldLocal.find((h) => h.id === id);
    if (!bill) return;
    set({
      items: bill.items,
      billDiscount: bill.billDiscount,
      vatEnabled: bill.vatEnabled,
      customer: bill.customer,
      heldLocal: get().heldLocal.filter((h) => h.id !== id),
      payments: [{ method: 'cash', amount: 0 }],
      splitMode: false,
    });
  },

  totals: (vatPercent = 5) => {
    const items = get().items.map((i) => {
      const calc = computeItemLine(i);
      return { ...i, ...calc };
    });
    const subtotal = items.reduce((s, i) => s + i.line_total, 0);
    const cost = items.reduce(
      (s, i) => s + (i.total_cost != null ? i.total_cost : (i.cost_price || 0) * i.qty),
      0,
    );
    const discountPercent = get().billDiscount;
    const discount = Math.round((subtotal * discountPercent) / 100);
    const afterDiscount = Math.max(0, subtotal - discount);
    const profit = afterDiscount - cost;
    const vat = get().vatEnabled ? Math.round(afterDiscount * (vatPercent / 100)) : 0;
    const total = afterDiscount + vat;
    return {
      items,
      subtotal,
      cost,
      profit,
      discount,
      discountPercent,
      vat,
      total,
      vatEnabled: get().vatEnabled,
    };
  },
}));

