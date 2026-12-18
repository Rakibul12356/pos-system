import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Boxes,
  CalendarDays,
  CreditCard,
  Package,
  Receipt,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ErrorState } from '@/components/common/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuthStore } from '@/features/auth/store/authStore';
import api from '@/lib/axios';
import { cn, formatDhaka, formatTaka, toBengaliDigits } from '@/lib/utils';
import { t } from '@/config/strings';
import { useDashboard } from '@/hooks/dashboard/useDashboard';

const PAY_COLORS = {
  cash: '#059669',
  bkash: '#e11d48',
  card: '#2563eb',
  due: '#d97706',
};

function deltaPercent(today, yesterday) {
  if (!yesterday) return today > 0 ? 100 : 0;
  return Math.round(((today - yesterday) / yesterday) * 100);
}

function StatCard({ label, value, icon: Icon, tone = 'emerald', hint, trend }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    rose: 'bg-rose-50 text-rose-700',
    slate: 'bg-slate-100 text-slate-700',
    violet: 'bg-teal-50 text-teal-700',
  };

  return (
    <div className="card relative overflow-hidden p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          {hint ? <p className="mt-1.5 text-xs text-slate-400">{hint}</p> : null}
          {typeof trend === 'number' ? (
            <p
              className={cn(
                'mt-2 inline-flex items-center gap-1 text-xs font-semibold',
                trend >= 0 ? 'text-emerald-600' : 'text-rose-600',
              )}
            >
              {trend >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
              {Math.abs(trend)}% {t.dashboard.vsYesterday}
            </p>
          ) : null}
        </div>
        <div className={cn('rounded-xl p-2.5', tones[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function Panel({ title, action, children, className }) {
  return (
    <section className={cn('card flex flex-col overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
        {action}
      </div>
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, isError, refetch } = useDashboard();
  const settingsQ = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/settings')).data,
  });
  const bengali = !!settingsQ.data?.bengali_digits;
  const shopName = settingsQ.data?.shop_name || t.appName;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (isError) return <ErrorState onRetry={refetch} />;

  const fmt = (v) => formatTaka(v, { bengali });
  const num = (v) => (bengali ? toBengaliDigits(v) : String(v));
  const salesTrend = deltaPercent(data.today_sales, data.yesterday_sales);
  const chartData = (data.sales_chart || []).map((r) => ({
    ...r,
    label: r.date.slice(5),
    display: r.total / 100,
  }));
  const maxTopQty = Math.max(...(data.top_products || []).map((p) => p.qty), 1);
  const paymentTotal = (data.payment_mix || []).reduce((s, p) => s + p.amount, 0) || 1;

  const quickLinks = [
    { to: '/pos', label: t.dashboard.openPos, icon: ShoppingCart },
    { to: '/sales', label: t.dashboard.viewSales, icon: Receipt },
    { to: '/inventory', label: t.dashboard.manageStock, icon: Package },
    { to: '/customers', label: t.dashboard.viewCustomers, icon: Users },
  ];

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 p-5 text-white shadow-sm sm:p-6">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.25), transparent 40%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.18), transparent 35%)',
          }}
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-emerald-100/90">
              {t.dashboard.welcome}
              {user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{shopName}</h1>
            <p className="mt-2 max-w-xl text-sm text-emerald-50/85">{t.dashboard.subtitle}</p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-50 backdrop-blur">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDhaka(new Date(), 'EEEE, dd MMM yyyy')}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:max-w-xl">
            {quickLinks.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20"
              >
                <Icon className="h-4 w-4 shrink-0 opacity-90" />
                <span className="truncate">{label}</span>
                <ArrowRight className="ml-auto h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label={t.dashboard.todaySales}
          value={fmt(data.today_sales)}
          icon={TrendingUp}
          tone="emerald"
          trend={salesTrend}
        />
        <StatCard
          label={t.dashboard.todayProfit}
          value={fmt(data.today_profit)}
          icon={Banknote}
          tone="sky"
          hint={`${num(data.today_orders)} ${t.dashboard.todayOrders.toLowerCase()}`}
        />
        <StatCard
          label={t.dashboard.dueTotal}
          value={fmt(data.due_total)}
          icon={Wallet}
          tone="amber"
        />
        <StatCard
          label={t.dashboard.weekSales}
          value={fmt(data.week_sales)}
          icon={Receipt}
          tone="violet"
        />
        <StatCard
          label={t.dashboard.cashBalance}
          value={fmt(data.cash_balance)}
          icon={CreditCard}
          tone="slate"
        />
        <StatCard
          label={t.dashboard.todayExpenses}
          value={fmt(data.today_expenses)}
          icon={AlertTriangle}
          tone="rose"
          hint={`${num(data.low_stock_count)} ${t.dashboard.lowStock.toLowerCase()}`}
        />
      </div>

      {/* Mini counts */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: t.dashboard.products, value: data.products_count, icon: Boxes },
          { label: t.dashboard.customers, value: data.customers_count, icon: Users },
          { label: t.dashboard.invoices, value: data.invoices_count, icon: Receipt },
          { label: t.dashboard.monthSales, value: fmt(data.month_sales), icon: CalendarDays, money: true },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
          >
            <div className="rounded-xl bg-slate-100 p-2 text-slate-600">
              <item.icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className="truncate text-base font-bold text-slate-900">
                {item.money ? item.value : num(item.value)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Chart + payment */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title={t.dashboard.salesChart} className="xl:col-span-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={48} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                  }}
                  formatter={(v, _n, item) => [
                    fmt(v * 100),
                    `${item?.payload?.orders || 0} orders`,
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="display"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#salesFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title={t.dashboard.paymentMix}>
          <div className="flex h-44 items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.payment_mix || []}
                  dataKey="amount"
                  nameKey="method"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={3}
                >
                  {(data.payment_mix || []).map((entry) => (
                    <Cell
                      key={entry.method}
                      fill={PAY_COLORS[entry.method] || '#64748b'}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => fmt(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-2">
            {(data.payment_mix || []).map((p) => (
              <li key={p.method} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 capitalize text-slate-600">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: PAY_COLORS[p.method] || '#64748b' }}
                  />
                  {p.method}
                </span>
                <span className="font-semibold text-slate-800">
                  {Math.round((p.amount / paymentTotal) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* Lists row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title={t.dashboard.topProducts}
          action={
            <Link to="/inventory" className="text-xs font-semibold text-emerald-700 hover:underline">
              {t.dashboard.viewAll}
            </Link>
          }
        >
          <ul className="space-y-3">
            {(data.top_products || []).map((p, idx) => (
              <li key={p.product_id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-slate-800">
                    <span className="mr-2 text-slate-400">{idx + 1}.</span>
                    {p.name}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-slate-500">
                    {num(p.qty)} {t.dashboard.units}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.max(8, (p.qty / maxTopQty) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title={t.dashboard.lowStock}
          action={
            <Link to="/inventory" className="text-xs font-semibold text-emerald-700 hover:underline">
              {t.dashboard.viewAll}
            </Link>
          }
        >
          {(data.low_stock || []).length === 0 ? (
            <p className="text-sm text-slate-500">{t.dashboard.noLowStock}</p>
          ) : (
            <ul className="space-y-2.5">
              {data.low_stock.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50/60 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-500">
                      Min {num(p.min_stock)} {p.unit}
                    </p>
                  </div>
                  <Badge tone="amber">
                    {num(p.stock)} {p.unit}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={t.dashboard.dueCustomers}
          action={
            <Link to="/customers" className="text-xs font-semibold text-emerald-700 hover:underline">
              {t.dashboard.viewAll}
            </Link>
          }
        >
          {(data.due_customers || []).length === 0 ? (
            <p className="text-sm text-slate-500">{t.dashboard.noDue}</p>
          ) : (
            <ul className="space-y-2.5">
              {data.due_customers.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.mobile || '—'}</p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-amber-700">
                    {fmt(c.due_balance)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Recent sales */}
      <Panel
        title={t.dashboard.recentSales}
        action={
          <Link to="/sales" className="text-xs font-semibold text-emerald-700 hover:underline">
            {t.dashboard.viewAll}
          </Link>
        }
      >
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-slate-400">
                <th className="pb-3 font-semibold">{t.sales.invoice}</th>
                <th className="pb-3 font-semibold">{t.common.date}</th>
                <th className="pb-3 font-semibold">{t.sales.cashier}</th>
                <th className="pb-3 font-semibold">{t.pos.customer}</th>
                <th className="pb-3 font-semibold">{t.common.total}</th>
                <th className="pb-3 font-semibold">{t.common.status}</th>
              </tr>
            </thead>
            <tbody>
              {(data.recent_sales || []).map((sale) => (
                <tr key={sale.id} className="border-t border-slate-100">
                  <td className="py-3 font-semibold text-slate-800">{sale.invoice_no}</td>
                  <td className="py-3 text-slate-500">{formatDhaka(sale.created_at)}</td>
                  <td className="py-3 text-slate-600">{sale.cashier_name}</td>
                  <td className="py-3 text-slate-600">{sale.customer_name || '—'}</td>
                  <td className="py-3 font-bold text-slate-900">{fmt(sale.total)}</td>
                  <td className="py-3">
                    <Badge tone={sale.status === 'completed' ? 'green' : 'amber'}>
                      {sale.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
