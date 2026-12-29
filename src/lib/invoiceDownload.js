import { formatDhaka, formatTaka } from '@/lib/utils';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Download a self-contained, printable HTML invoice for a sale.
 * @param {object} sale
 * @param {object} [shop]
 */
export function downloadInvoice(sale, shop = {}) {
  const s = shop || sale.shop || {};
  const rows = (sale.items || [])
    .map(
      (item) => `
      <tr>
        <td>
          <div style="font-weight:600">${esc(item.name)}</div>
          <div style="color:#64748b;font-size:12px">${item.qty} × ${esc(formatTaka(item.unit_price))}</div>
        </td>
        <td style="text-align:right;font-weight:600">${esc(formatTaka(item.line_total))}</td>
      </tr>`,
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(sale.invoice_no)} — ${esc(s.shop_name || 'Dokaan Mart')}</title>
  <style>
    body { font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background:#f8fafc; color:#0f172a; margin:0; padding:24px; }
    .card { max-width:440px; margin:0 auto; background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:24px; box-shadow:0 4px 16px rgba(15,23,42,.06); }
    .center { text-align:center; }
    h1 { margin:0; font-size:20px; }
    .muted { color:#64748b; font-size:12px; margin:4px 0 0; }
    hr { border:none; border-top:1px dashed #cbd5e1; margin:14px 0; }
    table { width:100%; border-collapse:collapse; font-size:14px; }
    td { padding:7px 0; vertical-align:top; border-bottom:1px solid #f1f5f9; }
    .row { display:flex; justify-content:space-between; font-size:13px; margin:5px 0; }
    .total { font-size:16px; font-weight:800; margin-top:8px; padding-top:8px; border-top:1px solid #e2e8f0; }
    .btn { display:block; width:100%; margin-top:16px; padding:10px; border:none; border-radius:10px; background:#16a34a; color:#fff; font-weight:700; cursor:pointer; }
    @media print { body { background:#fff; padding:0; } .card { border:none; box-shadow:none; } .btn { display:none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="center">
      <h1>${esc(s.shop_name || 'Dokaan Mart')}</h1>
      ${s.address ? `<p class="muted">${esc(s.address)}</p>` : ''}
      ${s.phone ? `<p class="muted">${esc(s.phone)}</p>` : ''}
    </div>
    <hr />
    <div class="row"><span>Invoice</span><strong>${esc(sale.invoice_no)}</strong></div>
    <div class="row"><span>Date</span><span>${esc(formatDhaka(sale.created_at))}</span></div>
    <div class="row"><span>Cashier</span><span>${esc(sale.cashier_name || '—')}</span></div>
    ${sale.customer_name ? `<div class="row"><span>Customer</span><span>${esc(sale.customer_name)}</span></div>` : ''}
    <hr />
    <table><tbody>${rows}</tbody></table>
    <hr />
    <div class="row"><span>Subtotal</span><span>${esc(formatTaka(sale.subtotal))}</span></div>
    <div class="row"><span>Discount</span><span>${esc(formatTaka(sale.discount || 0))}</span></div>
    <div class="row"><span>VAT</span><span>${esc(formatTaka(sale.vat || 0))}</span></div>
    <div className="row total"><span>Grand Total</span><span>${esc(formatTaka(sale.total))}</span></div>
    ${(sale.returned_amount || 0) > 0 ? `<div class="row" style="color:#b45309"><span>Returned</span><span>-${esc(formatTaka(sale.returned_amount))}</span></div><div class="row" style="font-weight:700"><span>Net Total</span><span>${esc(formatTaka(Math.max(0, (sale.total || 0) - sale.returned_amount)))}</span></div>` : ''}
    <div class="row"><span>Paid</span><span>${esc(formatTaka(sale.paid_amount ?? sale.total))}</span></div>
    ${(sale.due_amount || 0) > 0 ? `<div class="row" style="color:#b45309;font-weight:700"><span>Due</span><span>${esc(formatTaka(sale.due_amount))}</span></div>` : ''}
    ${s.receipt_footer ? `<hr /><p class="center muted">${esc(s.receipt_footer)}</p>` : ''}
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sale.invoice_no || 'invoice'}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
