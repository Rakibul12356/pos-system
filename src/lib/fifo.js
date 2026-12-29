/**
 * Compute FIFO cost and revenue breakdown across active batches (oldest-first).
 * @param {Array<{ id?: string, remaining_qty: number, cost_price: number, sale_price?: number }>} batches
 * @param {number} qty
 * @param {number} fallbackCost
 * @param {number} fallbackPrice
 */
export function allocateFifo(batches = [], qty = 0, fallbackCost = 0, fallbackPrice = 0) {
  let left = Math.max(0, Math.floor(Number(qty) || 0));
  let totalCost = 0;
  let totalGross = 0;
  let allocatedQty = 0;
  const allocations = [];

  for (const b of batches) {
    if (left <= 0) break;
    const rem = Math.max(0, Number(b.remaining_qty) || 0);
    if (rem <= 0) continue;
    const take = Math.min(left, rem);
    const unitCost = Number(b.cost_price) || 0;
    const unitPrice = Number(b.sale_price ?? fallbackPrice) || 0;
    totalCost += take * unitCost;
    totalGross += take * unitPrice;
    allocatedQty += take;
    allocations.push({
      batch_id: b.id,
      qty: take,
      cost_price: unitCost,
      unit_price: unitPrice,
    });
    left -= take;
  }

  if (left > 0) {
    const unitCost = Number(fallbackCost) || 0;
    const unitPrice = Number(fallbackPrice) || 0;
    totalCost += left * unitCost;
    totalGross += left * unitPrice;
    allocatedQty += left;
  }

  return {
    qty: allocatedQty,
    totalCost,
    totalGross,
    avgCost: allocatedQty > 0 ? Math.round(totalCost / allocatedQty) : Number(fallbackCost) || 0,
    avgPrice: allocatedQty > 0 ? Math.round(totalGross / allocatedQty) : Number(fallbackPrice) || 0,
    allocations,
  };
}
