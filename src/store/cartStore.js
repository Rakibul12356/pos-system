import { create } from 'zustand';

function lineTotal(item) {
  const base = item.unit_price * item.qty;
  return Math.max(0, base - (item.discount || 0));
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
    const items = [...get().items];
    const idx = items.findIndex((i) => i.product_id === product.id);
    if (idx >= 0) {
      items[idx] = { ...items[idx], qty: items[idx].qty + qty };
    } else {
      items.push({
        product_id: product.id,
        name: product.name,
        unit: product.unit,
        unit_price: product.sale_price,
        cost_price: product.cost_price,
        qty,
        discount: 0,
      });
    }
    set({ items });
  },

  setQty: (productId, qty) => {
    const q = Math.max(0, Number(qty) || 0);
    set({
      items: get()
        .items.map((i) => (i.product_id === productId ? { ...i, qty: q } : i))
        .filter((i) => i.qty > 0),
    });
  },

  bumpQty: (productId, delta) => {
    const item = get().items.find((i) => i.product_id === productId);
    if (!item) return;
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
    const items = get().items.map((i) => ({ ...i, line_total: lineTotal(i) }));
    const subtotal = items.reduce((s, i) => s + i.line_total, 0);
    const discountPercent = get().billDiscount;
    const discount = Math.round((subtotal * discountPercent) / 100);
    const afterDiscount = Math.max(0, subtotal - discount);
    const vat = get().vatEnabled ? Math.round(afterDiscount * (vatPercent / 100)) : 0;
    const total = afterDiscount + vat;
    return {
      items,
      subtotal,
      discount,
      discountPercent,
      vat,
      total,
      vatEnabled: get().vatEnabled,
    };
  },
}));

