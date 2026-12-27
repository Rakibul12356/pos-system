import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Boxes,
  CalendarDays,
  Download,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { Button } from '@/components/ui/Button';
import { useReport } from '@/hooks/reports/useReports';
import { cn, downloadCsv, formatDhaka, formatTaka, todayDhaka } from '@/lib/utils';
import { t } from '@/config/strings';

const TYPES = [
  { id: 'daily_sales', label: t.reports.dailySales, icon: BarChart3 },
  { id: 'monthly_sales', label: t.reports.monthlySales, icon: TrendingUp },
  { id: 'profit_loss', label: t.reports.profitLoss, icon: Wallet },
  { id: 'stock', label: t.reports.stockReport, icon: Boxes },
  { id: 'due', label: t.reports.dueReport, icon: Users },
  { id: 'top_products', label: t.reports.topProducts, icon: Award },
  { id: 'cashier_wise', label: t.reports.cashierWise, icon: UserCheck },
];

const HEADER_LABELS = {
  period: 'Period',
  sales: 'Sales',
  count: 'Orders',
  profit: 'Profit',
  label: 'Particulars',
  amount: 'Amount',
  name: 'Name',
  stock: 'Stock',
  min_stock: 'Min Stock',
  cost_value: 'Cost Value',
  sale_value: 'Sale Value',
  mobile: 'Mobile',
  due: 'Due Balance',
  qty: 'Qty Sold',
  revenue: 'Revenue',
  cashier: 'Cashier',
  total: 'Total Sales',
};

const MONEY_KEY_RE = /amount|sales|revenue|profit|due|cost_value|sale_value|total/i;

export default function ReportsPage() {
  const [type, setType] = useState('daily_sales');
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return formatDhaka(d, 'yyyy-MM-dd');
  });
  const [to, setTo] = useState(todayDhaka());

  const reportQ = useReport({ type, from, to });

  const columns = useMemo(() => {
    const rows = reportQ.data?.rows || [];
    if (!rows.length) return [{ accessorKey: 'empty', header: t.common.empty }];
    return Object.keys(rows[0]).map((key) => ({
      accessorKey: key,
      header: HEADER_LABELS[key] || key.replace(/_/g, ' '),
      cell: ({ getValue }) => {
        const v = getValue();
        if (typeof v === 'number' && MONEY_KEY_RE.test(key)) {
          const text = formatTaka(v);
          if (key === 'profit') {
            return (
              <span className={cn('font-semibold', v >= 0 ? 'text-emerald-700' : 'text-rose-600')}>
                {text}
              </span>
            );
          }
          if (key === 'due') {
            return <span className="font-semibold text-amber-700">{text}</span>;
          }
          if (key === 'amount' && v < 0) {
            return <span className="font-semibold text-rose-600">{text}</span>;
          }
          return <span className="font-semibold text-slate-900">{text}</span>;
        }
        if (key === 'period' || key === 'label' || key === 'name' || key === 'cashier') {
          return <span className="font-semibold text-slate-800">{String(v)}</span>;
        }
        return String(v);
      },
    }));
  }, [reportQ.data]);

  const exportCsv = () => {
    const rows = reportQ.data?.rows || [];
    if (!rows.length) return;
    const keys = Object.keys(rows[0]);
    downloadCsv(`report-${type}.csv`, [keys, ...rows.map((r) => keys.map((k) => r[k]))]);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.reports.title}
        subtitle="Track sales performance, profit & loss, stock value, and customer dues."
        actions={
          <Button
            variant="secondary"
            className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            onClick={exportCsv}
          >
            <Download className="h-4 w-4" />
            {t.common.export}
          </Button>
        }
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] xl:pb-0 [&::-webkit-scrollbar]:hidden">
            {TYPES.map((item) => {
              const Icon = item.icon;
              const active = type === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm',
                    active
                      ? 'bg-brand-500 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 sm:w-fit sm:flex-nowrap">
            <CalendarDays className="h-4 w-4 shrink-0 text-brand-600" />
            <input
              type="date"
              className="h-8 min-w-0 flex-1 border-0 bg-transparent text-xs text-slate-700 outline-none sm:flex-none sm:text-sm"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              aria-label={t.common.from}
            />
            <span className="text-xs font-medium text-slate-400">to</span>
            <input
              type="date"
              className="h-8 min-w-0 flex-1 border-0 bg-transparent text-xs text-slate-700 outline-none sm:flex-none sm:text-sm"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              aria-label={t.common.to}
            />
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={reportQ.data?.rows || []}
        isLoading={reportQ.isLoading}
        isError={reportQ.isError}
        onRetry={reportQ.refetch}
      />
    </div>
  );
}
