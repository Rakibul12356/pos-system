import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { formatDhaka, formatTaka } from '@/lib/utils';
import { t } from '@/config/strings';

export function ReceiptModal({ open, onClose, sale, bengali }) {
  if (!sale) return null;
  const shop = sale.shop || {};

  return (
    <Modal open={open} onClose={onClose} title={t.pos.receipt}>
      <div className="no-print mb-3 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t.common.close}
        </Button>
        <Button onClick={() => window.print()}>{t.common.print}</Button>
      </div>

      <div className="receipt-print mx-auto max-w-[80mm] bg-white p-3 font-mono text-[12px] text-black">
        <div className="text-center">
          <p className="text-base font-bold">{shop.shop_name || 'Dokaan Mart'}</p>
          <p>{shop.address}</p>
          <p>{shop.phone}</p>
          <hr className="my-2 border-dashed border-black" />
          <p>
            {sale.invoice_no} · {formatDhaka(sale.created_at)}
          </p>
          {sale.customer_name ? <p>{t.pos.customer}: {sale.customer_name}</p> : null}
          <p>
            {t.sales.cashier}: {sale.cashier_name}
          </p>
          <hr className="my-2 border-dashed border-black" />
        </div>
        <table className="w-full">
          <tbody>
            {sale.items.map((item) => (
              <tr key={item.product_id}>
                <td className="py-1 align-top">
                  <div>{item.name}</div>
                  <div>
                    {item.qty} x {formatTaka(item.unit_price, { bengali, showSymbol: false })}
                  </div>
                </td>
                <td className="py-1 text-right align-top">
                  {formatTaka(item.line_total, { bengali, showSymbol: false })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr className="my-2 border-dashed border-black" />
        <div className="space-y-1">
          <div className="flex justify-between">
            <span>{t.pos.subtotal}</span>
            <span>{formatTaka(sale.subtotal, { bengali })}</span>
          </div>
          <div className="flex justify-between">
            <span>{t.pos.discount}</span>
            <span>{formatTaka(sale.discount, { bengali })}</span>
          </div>
          <div className="flex justify-between">
            <span>{t.pos.vat}</span>
            <span>{formatTaka(sale.vat, { bengali })}</span>
          </div>
          <div className="flex justify-between text-sm font-bold">
            <span>{t.pos.grandTotal}</span>
            <span>{formatTaka(sale.total, { bengali })}</span>
          </div>
          {(sale.returned_amount || 0) > 0 ? (
            <>
              <div className="flex justify-between text-amber-700">
                <span>Returned</span>
                <span>-{formatTaka(sale.returned_amount, { bengali })}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>Net Total</span>
                <span>
                  {formatTaka(Math.max(0, (sale.total || 0) - sale.returned_amount), { bengali })}
                </span>
              </div>
            </>
          ) : null}
          {(sale.due_amount || 0) > 0 ? (
            <>
              <div className="flex justify-between">
                <span>{t.common.paid}</span>
                <span>{formatTaka(sale.paid_amount || 0, { bengali })}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>{t.common.due}</span>
                <span>{formatTaka(sale.due_amount, { bengali })}</span>
              </div>
            </>
          ) : null}
        </div>
        <hr className="my-2 border-dashed border-black" />
        <p className="text-center">{shop.receipt_footer}</p>
      </div>
    </Modal>
  );
}
