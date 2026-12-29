import { useEffect, useRef } from 'react';
import { ScanBarcode } from 'lucide-react';
import { t } from '@/config/strings';

/** Always-focused barcode field for scanner (digits + Enter). */
export function BarcodeInput({ onScan, disabled }) {
  const ref = useRef(null);

  useEffect(() => {
    const focus = () => {
      if (document.activeElement?.dataset?.keepFocus === 'true') return;
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        const el = document.activeElement;
        if (el !== ref.current && el.dataset?.posField !== 'barcode') return;
      }
      ref.current?.focus();
    };
    const id = setInterval(focus, 800);
    focus();
    return () => clearInterval(id);
  }, []);

  return (
    <div className="relative">
      <ScanBarcode className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600" />
      <input
        ref={ref}
        data-pos-field="barcode"
        className="input border-brand-300 bg-brand-50/40 pl-10 font-mono font-medium dark:border-brand-800 dark:bg-brand-950/30"
        placeholder={t.pos.barcodeHint}
        disabled={disabled}
        aria-label={t.common.barcode}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            const code = e.currentTarget.value.trim();
            if (code) {
              onScan(code);
              e.currentTarget.value = '';
            }
          }
        }}
      />
    </div>
  );
}
