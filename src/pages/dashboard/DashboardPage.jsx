import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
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
  Package,
  Pencil,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { ErrorState } from '@/components/common/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/axios';
import { cn, formatDhaka, formatTaka, fromPaisa, toBengaliDigits, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';
import { useDashboard } from '@/hooks/dashboard/useDashboard';

const PAY_COLORS = {
  cash: '#22c55e',
  bkash: '#e11d48',
  card: '#2563eb',
  due: '#d97706',
};

const SALES_RANGES = [
  { value: '7d', label: 'Last 7 days' },
  { value: '15d', label: 'Last 15 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '3m', label: 'Last 3 months' },
  { value: '6m', label: 'Last 6 months' },
  { value: '12m', label: 'Last 12 months' },
];

function deltaPercent(today, yesterday) {
  if (!yesterday) return today > 0 ? 100 : 0;
  return Math.round(((today - yesterday) / yesterday) * 100);
}

function StatCard({ label, value, icon: Icon, tone = 'emerald', hint, trend, to }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    rose: 'bg-rose-50 text-rose-700',
    slate: 'bg-slate-100 text-slate-700',
    violet: 'bg-teal-50 text-teal-700',
  };

  const inner = (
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
  );

  if (to) {
    return (
      <Link
        to={to}
        className="card relative block overflow-hidden p-4 transition hover:border-brand-300 hover:shadow-md"
      >
        {inner}
      </Link>
    );
  }

  return <div className="card relative overflow-hidden p-4">{inner}</div>;
}

function Panel({ title, action, children, className }) {
  return (
    <section className={cn('card flex min-w-0 flex-col overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
        {action}
      </div>
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}

function SalesDiffTooltip({ active, payload, label, fmt }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  const diff = (row?.total || 0) - (row?.target || 0);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs shadow-lg">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="font-semibold text-slate-700">{label}</span>
        <span
          className={cn(
            'rounded-md px-2 py-0.5 font-bold text-white',
            diff >= 0 ? 'bg-brand-500' : 'bg-rose-500',
          )}
        >
          {diff >= 0 ? `+${fmt(diff)}` : `-${fmt(Math.abs(diff))}`}
        </span>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4 text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Target
          </span>
          <span className="font-semibold text-slate-900">{fmt(row?.target || 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            Sales
          </span>
          <span className="font-semibold text-slate-900">{fmt(row?.total || 0)}</span>
        </div>
      </div>
    </div>
  );
}

function ProfitExpenseTooltip({ active, payload, label, fmt }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  const net = (row?.profit || 0) - (row?.expense || 0);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs shadow-lg">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="font-semibold text-slate-700">{label}</span>
        <span
          className={cn(
            'rounded-md px-2 py-0.5 font-bold text-white',
            net >= 0 ? 'bg-brand-500' : 'bg-rose-500',
          )}
        >
          Net: {net >= 0 ? `+${fmt(net)}` : `-${fmt(Math.abs(net))}`}
        </span>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4 text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            Sales
          </span>
          <span className="font-semibold text-slate-900">{fmt(row?.total || 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            Profit
          </span>
          <span className="font-semibold text-slate-900">{fmt(row?.profit || 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Expense
          </span>
          <span className="font-semibold text-slate-900">{fmt(row?.expense || 0)}</span>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [salesRange, setSalesRange] = useState('7d');
  const [diffRange, setDiffRange] = useState('7d');
  const [pnlRange, setPnlRange] = useState('7d');
  const [targetType, setTargetType] = useState('daily');
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetForm, setTargetForm] = useState({ daily: '2500', weekly: '21000' });
  const { data, isLoading, isError, refetch } = useDashboard(salesRange, diffRange, pnlRange);
  const settingsQ = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/settings')).data,
  });
  const saveTargets = useMutation({
    mutationFn: async (payload) => (await api.put('/settings', payload)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: ['settings'] });
      setTargetOpen(false);
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });
  const bengali = !!settingsQ.data?.bengali_digits;
  const shopName = settingsQ.data?.shop_name || t.appName;
  const dailyTarget = settingsQ.data?.daily_target ?? 250000;
  const weeklyTarget = settingsQ.data?.weekly_target ?? 2100000;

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
  const activeRangeLabel = SALES_RANGES.find((r) => r.value === salesRange)?.label || 'Last 7 days';
  const chartData = (data.sales_chart || []).map((r) => ({
    ...r,
    label: r.label || r.date.slice(5),
    display: r.total / 100,
  }));
  const isMonthlyDiff = diffRange === '3m' || diffRange === '6m' || diffRange === '12m';
  const perDayTarget = targetType === 'weekly' ? Math.round(weeklyTarget / 7) : dailyTarget;
  const diffChartData = (data.sales_diff_chart || []).map((r) => {
    let target = perDayTarget;
    if (isMonthlyDiff) {
      const [y, m] = r.date.split('-').map(Number);
      const daysInMonth = new Date(y, m, 0).getDate();
      target = Math.round((targetType === 'weekly' ? weeklyTarget / 7 : dailyTarget) * daysInMonth);
    }
    return {
      ...r,
      label: r.label || r.shortLabel || r.date.slice(5),
      target,
      targetDisplay: target / 100,
      salesDisplay: r.total / 100,
    };
  });
  const pnlChartData = (data.sales_profit_expense_chart || []).map((r) => ({
    ...r,
    label: r.label || r.shortLabel || r.date.slice(5),
    salesDisplay: (r.total || 0) / 100,
    profitDisplay: (r.profit || 0) / 100,
    expenseDisplay: (r.expense || 0) / 100,
  }));
  const pnlTotals = pnlChartData.reduce(
    (acc, r) => ({
      sales: acc.sales + (r.total || 0),
      profit: acc.profit + (r.profit || 0),
      expense: acc.expense + (r.expense || 0),
    }),
    { sales: 0, profit: 0, expense: 0 },
  );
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
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-brand-600 to-brand-500 p-5 text-white shadow-sm sm:p-6">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.25), transparent 40%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.18), transparent 35%)',
          }}
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-white/90">
              {t.dashboard.welcome}
              {user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{shopName}</h1>
            <p className="mt-2 max-w-xl text-sm text-white/85">{t.dashboard.subtitle}</p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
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
          label={t.dashboard.monthSales}
          value={fmt(data.month_sales)}
          icon={CalendarDays}
          tone="emerald"
        />
        <StatCard
          label={t.dashboard.monthProfit}
          value={fmt(data.month_profit || 0)}
          icon={Banknote}
          tone="sky"
          hint={`${num(data.month_orders || 0)} orders this month`}
        />
        <StatCard
          label={t.dashboard.dueTotal}
          value={fmt(data.due_total)}
          icon={Wallet}
          tone="amber"
          to="/customers"
        />
        <StatCard
          label={t.dashboard.supplierDue}
          value={fmt(data.supplier_due_total || 0)}
          icon={Truck}
          tone="violet"
          to="/suppliers"
          hint={`${num(data.supplier_due_count || 0)} suppliers with due`}
        />
        <StatCard
          label={t.dashboard.monthPurchases}
          value={fmt(data.month_purchases || 0)}
          icon={ShoppingBag}
          tone="slate"
          to="/inventory"
          hint={`${num(data.month_purchases_count || 0)} purchases this month`}
        />
        <StatCard
          label={t.dashboard.monthExpenses}
          value={fmt(data.month_expenses || 0)}
          icon={AlertTriangle}
          tone="rose"
          to="/accounting"
          hint={`${num(data.month_expenses_count || 0)} entries this month`}
        />
      </div>

      {/* Mini counts */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: t.dashboard.products, value: data.products_count, icon: Boxes },
          {
            label: t.dashboard.todayExpenses,
            value: fmt(data.today_expenses),
            icon: AlertTriangle,
            money: true,
            to: '/accounting',
          },
          {
            label: t.dashboard.todayProfit,
            value: fmt(data.today_profit),
            icon: Banknote,
            money: true,
            sub: `${num(data.today_orders)} orders`,
          },
          {
            label: t.dashboard.todaySales,
            value: fmt(data.today_sales),
            icon: TrendingUp,
            money: true,
            trend: salesTrend,
          },
        ].map((item) => {
          const content = (
            <>
              <div className="rounded-xl bg-slate-100 p-2 text-slate-600">
                <item.icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-base font-bold text-slate-900">
                    {item.money ? item.value : num(item.value)}
                  </p>
                  {typeof item.trend === 'number' ? (
                    <span
                      className={cn(
                        'shrink-0 text-[11px] font-semibold',
                        item.trend >= 0 ? 'text-emerald-600' : 'text-rose-600',
                      )}
                    >
                      {item.trend >= 0 ? '+' : '-'}
                      {Math.abs(item.trend)}%
                    </span>
                  ) : item.sub ? (
                    <span className="shrink-0 text-[11px] font-medium text-slate-400">
                      {item.sub}
                    </span>
                  ) : null}
                </div>
              </div>
            </>
          );
          if (item.to) {
            return (
              <Link
                key={item.label}
                to={item.to}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition hover:border-brand-300 hover:shadow-md"
              >
                {content}
              </Link>
            );
          }
          return (
            <div
              key={item.label}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
            >
              {content}
            </div>
          );
        })}
      </div>

      {/* Chart + payment */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title={`Sales trend (${activeRangeLabel.replace('Last ', '')})`}
          action={
            <select
              aria-label="Sales trend range"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none transition hover:border-brand-300 focus:border-brand-500"
              value={salesRange}
              onChange={(e) => setSalesRange(e.target.value)}
            >
              {SALES_RANGES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          }
          className="xl:col-span-2"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22c55e" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#22c55e" stopOpacity={0.02} />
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
                  stroke="#22c55e"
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

      {/* Sales Difference */}
      <Panel
        title={
          <div className="flex flex-wrap items-center gap-2">
            <span>Sales Difference</span>
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
              {targetType === 'weekly'
                ? `Weekly: ${fmt(weeklyTarget)} (${fmt(perDayTarget)}/day)`
                : `Daily: ${fmt(dailyTarget)}/day`}
            </span>
          </div>
        }
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden items-center gap-3 text-xs font-medium text-slate-500 sm:flex">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
                Target
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand-500" />
                Sales
              </span>
            </div>
            <select
              aria-label="Target type"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none transition hover:border-brand-300 focus:border-brand-500"
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
            >
              <option value="daily">Daily Target</option>
              <option value="weekly">Weekly Target</option>
            </select>
            {user?.role === 'admin' ? (
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
                onClick={() => {
                  setTargetForm({
                    daily: String(fromPaisa(dailyTarget)),
                    weekly: String(fromPaisa(weeklyTarget)),
                  });
                  setTargetOpen(true);
                }}
              >
                <Pencil className="h-3 w-3" />
                Set Target
              </button>
            ) : null}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-slate-400">Show:</span>
              <select
                aria-label="Sales difference range"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none transition hover:border-brand-300 focus:border-brand-500"
                value={diffRange}
                onChange={(e) => setDiffRange(e.target.value)}
              >
                {SALES_RANGES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        }
      >
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={diffChartData}
              barSize={diffChartData.length <= 7 ? 38 : diffChartData.length <= 15 ? 20 : 10}
              barGap={diffChartData.length <= 7 ? 6 : diffChartData.length <= 15 ? 4 : 2}
              barCategoryGap="18%"
            >
              <CartesianGrid vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
                width={56}
                tickFormatter={(v) => `৳${num(v)}`}
              />
              <Tooltip
                cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                content={<SalesDiffTooltip fmt={fmt} />}
              />
              <Bar
                dataKey="targetDisplay"
                name="Target"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="salesDisplay"
                name="Sales"
                fill="#22c55e"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      {/* Sales, Profit & Expense */}
      <Panel
        title={
          <div className="flex flex-wrap items-center gap-2">
            <span>Sales, Profit &amp; Expenses</span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              Sales: {fmt(pnlTotals.sales)}
            </span>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              Profit: {fmt(pnlTotals.profit)}
            </span>
            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
              Expense: {fmt(pnlTotals.expense)}
            </span>
          </div>
        }
        action={
          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden items-center gap-3 text-xs font-medium text-slate-500 sm:flex">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand-500" />
                Sales
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
                Profit
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                Expense
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-slate-400">Show:</span>
              <select
                aria-label="Sales profit expense range"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none transition hover:border-brand-300 focus:border-brand-500"
                value={pnlRange}
                onChange={(e) => setPnlRange(e.target.value)}
              >
                {SALES_RANGES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        }
      >
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={pnlChartData}>
              <defs>
                <linearGradient id="pnlSalesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22c55e" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#22c55e" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="pnlProfitFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="pnlExpenseFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
                width={56}
                tickFormatter={(v) => `৳${num(v)}`}
              />
              <Tooltip content={<ProfitExpenseTooltip fmt={fmt} />} />
              <Area
                type="monotone"
                dataKey="salesDisplay"
                name="Sales"
                stroke="#22c55e"
                strokeWidth={2.5}
                fill="url(#pnlSalesFill)"
                activeDot={{ r: 5 }}
              />
              <Area
                type="monotone"
                dataKey="profitDisplay"
                name="Profit"
                stroke="#3b82f6"
                strokeWidth={2.5}
                fill="url(#pnlProfitFill)"
                activeDot={{ r: 5 }}
              />
              <Area
                type="monotone"
                dataKey="expenseDisplay"
                name="Expense"
                stroke="#f43f5e"
                strokeWidth={2.5}
                fill="url(#pnlExpenseFill)"
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>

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
        <div className="space-y-2.5 sm:hidden">
          {(data.recent_sales || []).length === 0 ? (
            <p className="text-sm text-slate-400">{t.common.empty}</p>
          ) : (
            (data.recent_sales || []).map((sale) => (
              <div
                key={sale.id}
                className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{sale.invoice_no}</span>
                    <Badge tone={sale.status === 'completed' ? 'green' : 'amber'}>
                      {sale.status}
                    </Badge>
                  </div>
                  <span className="text-sm font-extrabold text-slate-900">
                    {fmt(sale.total)}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span>{formatDhaka(sale.created_at)}</span>
                  <span>
                    {sale.cashier_name}
                    {sale.customer_name ? ` · ${sale.customer_name}` : ''}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden overflow-x-auto sm:block">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-slate-400">
                <th className="whitespace-nowrap px-3 pb-3 first:pl-0 font-semibold">{t.sales.invoice}</th>
                <th className="whitespace-nowrap px-3 pb-3 font-semibold">{t.common.date}</th>
                <th className="whitespace-nowrap px-3 pb-3 font-semibold">{t.sales.cashier}</th>
                <th className="whitespace-nowrap px-3 pb-3 font-semibold">{t.pos.customer}</th>
                <th className="whitespace-nowrap px-3 pb-3 font-semibold">{t.common.total}</th>
                <th className="whitespace-nowrap px-3 pb-3 last:pr-0 font-semibold">{t.common.status}</th>
              </tr>
            </thead>
            <tbody>
              {(data.recent_sales || []).map((sale) => (
                <tr key={sale.id} className="border-t border-slate-100">
                  <td className="whitespace-nowrap px-3 py-3 first:pl-0 font-semibold text-slate-800">{sale.invoice_no}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-500">{formatDhaka(sale.created_at)}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600">{sale.cashier_name}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600">{sale.customer_name || '—'}</td>
                  <td className="whitespace-nowrap px-3 py-3 font-bold text-slate-900">{fmt(sale.total)}</td>
                  <td className="whitespace-nowrap px-3 py-3 last:pr-0">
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

      <Modal open={targetOpen} onClose={() => setTargetOpen(false)} title="Sales Targets">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            saveTargets.mutate({
              daily_target: toPaisa(targetForm.daily),
              weekly_target: toPaisa(targetForm.weekly),
            });
          }}
        >
          <Input
            label="Daily Target (৳)"
            type="number"
            min="0"
            step="0.01"
            value={targetForm.daily}
            onChange={(e) => setTargetForm((s) => ({ ...s, daily: e.target.value }))}
            required
          />
          <Input
            label="Weekly Target (৳)"
            type="number"
            min="0"
            step="0.01"
            value={targetForm.weekly}
            onChange={(e) => setTargetForm((s) => ({ ...s, weekly: e.target.value }))}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setTargetOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={saveTargets.isPending}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
