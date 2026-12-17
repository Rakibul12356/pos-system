import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDashboard } from '../hooks/useDashboard';
import { formatTaka, toBengaliDigits } from '@/lib/utils';
import { t } from '@/config/strings';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axios';
import { Badge } from '@/components/ui/Badge';

function StatCard({ label, value }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { data, isLoading, isError, refetch } = useDashboard();
  const settingsQ = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/settings')).data,
  });
  const bengali = !!settingsQ.data?.bengali_digits;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError) return <ErrorState onRetry={refetch} />;

  const chartData = (data.sales_chart || []).map((r) => ({
    ...r,
    label: r.date.slice(5),
    display: r.total / 100,
  }));

  return (
    <div>
      <PageHeader title={t.dashboard.title} />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={t.dashboard.todaySales}
          value={formatTaka(data.today_sales, { bengali })}
        />
        <StatCard
          label={t.dashboard.todayProfit}
          value={formatTaka(data.today_profit, { bengali })}
        />
        <StatCard label={t.dashboard.dueTotal} value={formatTaka(data.due_total, { bengali })} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold">{t.dashboard.salesChart}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => formatTaka(v * 100, { bengali })} />
                <Area type="monotone" dataKey="display" stroke="#059669" fill="url(#salesFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <h2 className="mb-3 font-semibold">{t.dashboard.topProducts}</h2>
            <ul className="space-y-2">
              {(data.top_products || []).map((p) => (
                <li key={p.product_id} className="flex items-center justify-between text-sm">
                  <span className="truncate pr-2">{p.name}</span>
                  <Badge>
                    {bengali ? toBengaliDigits(p.qty) : p.qty} {t.dashboard.units}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-4">
            <h2 className="mb-3 font-semibold">{t.dashboard.lowStock}</h2>
            <ul className="space-y-2">
              {(data.low_stock || []).length === 0 ? (
                <li className="text-sm text-slate-500">{t.common.empty}</li>
              ) : (
                data.low_stock.map((p) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <span className="truncate pr-2">{p.name}</span>
                    <Badge tone="amber">
                      {p.stock}/{p.min_stock}
                    </Badge>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
