import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Download,
  Pencil,
  Plus,
  Receipt,
  Repeat,
  Search,
  Tag,
  Trash2,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { MonthlyExpenseModal } from '@/components/accounting/MonthlyExpenseModal';
import { MonthlyExpensesTab } from '@/components/accounting/MonthlyExpensesTab';
import {
  PAYMENT_METHODS,
  PRESET_CATEGORIES,
  categoryTone,
  defaultDateForMonth,
  formatMonthLabel,
  paymentMethodLabel,
} from '@/components/accounting/expenseConstants';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { dashboardKeys } from '@/hooks/dashboard/useDashboard';
import api from '@/lib/axios';
import { cn, downloadCsv, formatDhaka, formatTaka, fromPaisa, todayDhaka, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';
import { toast } from 'react-toastify';

function emptyForm() {
  return {
    categoryChoice: 'Rent',
    customCategory: '',
    amount: '',
    expense_date: todayDhaka(),
    method: 'cash',
    reference: '',
    note: '',
    monthly_expense_id: null,
    billing_month: null,
    saveAsMonthly: false,
    monthlyTitle: '',
    monthlyDueDay: '5',
  };
}

function formFromMonthlyTemplate(tpl, billingMonth) {
  const isPreset = PRESET_CATEGORIES.includes(tpl.category);
  return {
    categoryChoice: isPreset ? tpl.category : '__custom__',
    customCategory: isPreset ? '' : tpl.category || '',
    amount: String(fromPaisa(tpl.amount)),
    expense_date: defaultDateForMonth(billingMonth, tpl.due_day, todayDhaka()),
    method: tpl.method || 'cash',
    reference: tpl.reference || '',
    note: tpl.note || tpl.title || '',
    monthly_expense_id: tpl.id,
    billing_month: billingMonth,
    saveAsMonthly: false,
    monthlyTitle: '',
    monthlyDueDay: String(tpl.due_day || 5),
  };
}

export default function AccountingPage() {
  const currentMonth = todayDhaka().slice(0, 7);
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get('tab');
  const [tab, setTab] = useState(() =>
    paramTab === 'monthly' || paramTab === 'cashbook' ? paramTab : 'expenses',
  );

  // Expense filters
  const [q, setQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [expFrom, setExpFrom] = useState('');
  const [expTo, setExpTo] = useState('');
  const [expPage, setExpPage] = useState(1);
  const expPageSize = 10;
  const debouncedQ = useDebouncedValue(q, 200);

  // Add / Edit Expense modal
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Monthly recurring expenses
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [monthlyModalOpen, setMonthlyModalOpen] = useState(false);
  const [editingMonthly, setEditingMonthly] = useState(null);

  // Cashbook filters
  const [from, setFrom] = useState('');
  const [to, setTo] = useState(todayDhaka());
  const [cashPage, setCashPage] = useState(1);
  const cashPageSize = 10;

  const qc = useQueryClient();

  const allExpensesQ = useQuery({
    queryKey: ['expenses', 'all'],
    queryFn: async () => (await api.get('/expenses')).data,
  });

  const expensesQ = useQuery({
    queryKey: ['expenses', 'filtered', debouncedQ, categoryFilter, methodFilter, expFrom, expTo],
    queryFn: async () =>
      (
        await api.get('/expenses', {
          params: {
            q: debouncedQ || undefined,
            category: categoryFilter || undefined,
            method: methodFilter || undefined,
            from: expFrom || undefined,
            to: expTo || undefined,
          },
        })
      ).data,
  });

  const monthlyExpensesQ = useQuery({
    queryKey: ['monthly-expenses', selectedMonth],
    queryFn: async () =>
      (await api.get('/monthly-expenses', { params: { month: selectedMonth } })).data,
  });

  const currentMonthMonthlyQ = useQuery({
    queryKey: ['monthly-expenses', currentMonth],
    queryFn: async () =>
      (await api.get('/monthly-expenses', { params: { month: currentMonth } })).data,
  });

  const cashbookQ = useQuery({
    queryKey: ['cashbook', from, to],
    queryFn: async () =>
      (await api.get('/cashbook', { params: { from: from || undefined, to: to || undefined } }))
        .data,
  });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['expenses'] });
    qc.invalidateQueries({ queryKey: ['monthly-expenses'] });
    qc.invalidateQueries({ queryKey: ['cashbook'] });
    qc.invalidateQueries({ queryKey: dashboardKeys.all });
    qc.invalidateQueries({ queryKey: ['reports'] });
  };

  const createExpense = useMutation({
    mutationFn: async ({ expensePayload, monthlyPayload }) => {
      let nextPayload = { ...expensePayload };
      if (monthlyPayload) {
        const createdMonthly = (await api.post('/monthly-expenses', monthlyPayload)).data;
        nextPayload = {
          ...nextPayload,
          monthly_expense_id: createdMonthly.id,
          billing_month: nextPayload.expense_date.slice(0, 7),
        };
      }
      return (await api.post('/expenses', nextPayload)).data;
    },
    onSuccess: () => {
      toast.success(t.common.success);
      invalidateAll();
      setOpen(false);
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });

  const updateExpense = useMutation({
    mutationFn: async ({ id, payload }) => (await api.put(`/expenses/${id}`, payload)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      invalidateAll();
      setOpen(false);
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });

  const deleteExpense = useMutation({
    mutationFn: async (id) => (await api.delete(`/expenses/${id}`)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });

  const createMonthly = useMutation({
    mutationFn: async (payload) => (await api.post('/monthly-expenses', payload)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      invalidateAll();
      setMonthlyModalOpen(false);
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });

  const updateMonthly = useMutation({
    mutationFn: async ({ id, payload }) => (await api.put(`/monthly-expenses/${id}`, payload)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      invalidateAll();
      setMonthlyModalOpen(false);
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });

  const deleteMonthly = useMutation({
    mutationFn: async (id) => (await api.delete(`/monthly-expenses/${id}`)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });

  const stats = useMemo(() => {
    const list = allExpensesQ.data || [];
    const today = todayDhaka();
    const monthPrefix = today.slice(0, 7);
    const dateOf = (e) => e.expense_date || formatDhaka(e.created_at, 'yyyy-MM-dd');

    const todayTotal = list
      .filter((e) => dateOf(e) === today)
      .reduce((s, e) => s + e.amount, 0);
    const monthTotal = list
      .filter((e) => dateOf(e).startsWith(monthPrefix))
      .reduce((s, e) => s + e.amount, 0);
    const allTotal = list.reduce((s, e) => s + e.amount, 0);

    const byCat = {};
    list.forEach((e) => {
      byCat[e.category] = (byCat[e.category] || 0) + e.amount;
    });
    const breakdown = Object.entries(byCat)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
    const top = breakdown[0];
    const topPct = allTotal && top ? (top.amount / allTotal) * 100 : 0;

    return { todayTotal, monthTotal, allTotal, breakdown, top, topPct };
  }, [allExpensesQ.data]);

  const activeMonthlyTemplates = useMemo(
    () => (currentMonthMonthlyQ.data || []).filter((item) => item.active !== false),
    [currentMonthMonthlyQ.data],
  );

  const pendingCurrentMonth = useMemo(
    () => activeMonthlyTemplates.filter((item) => !item.is_paid_for_month),
    [activeMonthlyTemplates],
  );

  const filteredTotal = useMemo(
    () => (expensesQ.data || []).reduce((s, e) => s + e.amount, 0),
    [expensesQ.data],
  );

  const categoryOptions = useMemo(() => {
    const set = new Set(PRESET_CATEGORIES);
    (allExpensesQ.data || []).forEach((e) => {
      if (e.category) set.add(e.category);
    });
    return Array.from(set);
  }, [allExpensesQ.data]);

  const openModal = (item = null, monthlyTemplate = null, billingMonth = currentMonth) => {
    setEditing(item);
    if (item) {
      const isPreset = PRESET_CATEGORIES.includes(item.category);
      setForm({
        categoryChoice: isPreset ? item.category : '__custom__',
        customCategory: isPreset ? '' : item.category,
        amount: String(fromPaisa(item.amount)),
        expense_date: item.expense_date || formatDhaka(item.created_at, 'yyyy-MM-dd'),
        method: item.method || 'cash',
        reference: item.reference || '',
        note: item.note || '',
        monthly_expense_id: item.monthly_expense_id || null,
        billing_month: item.billing_month || null,
        saveAsMonthly: false,
        monthlyTitle: '',
        monthlyDueDay: '5',
      });
    } else if (monthlyTemplate) {
      setForm(formFromMonthlyTemplate(monthlyTemplate, billingMonth));
    } else {
      setForm(emptyForm());
    }
    setOpen(true);
  };

  const openMonthlyModal = (template = null) => {
    setEditingMonthly(template);
    setMonthlyModalOpen(true);
  };

  const handleSaveMonthly = (payload) => {
    if (editingMonthly) {
      updateMonthly.mutate({ id: editingMonthly.id, payload });
    } else {
      createMonthly.mutate(payload);
    }
  };

  const handleToggleMonthlyActive = (template) => {
    updateMonthly.mutate({
      id: template.id,
      payload: { active: template.active === false },
    });
  };

  const handleTemplateQuickFill = (templateId) => {
    if (!templateId) {
      setForm((s) => ({
        ...s,
        monthly_expense_id: null,
        billing_month: null,
      }));
      return;
    }
    const tpl = activeMonthlyTemplates.find((item) => item.id === templateId);
    if (!tpl) return;
    setForm(formFromMonthlyTemplate(tpl, currentMonth));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const category =
      form.categoryChoice === '__custom__'
        ? form.customCategory.trim()
        : form.categoryChoice.trim();
    const amount = toPaisa(form.amount);
    if (!category || amount <= 0) {
      toast.error(t.common.required);
      return;
    }
    const expenseDate = form.expense_date || todayDhaka();
    const editedMonthChanged =
      Boolean(editing) &&
      expenseDate.slice(0, 7) !== (editing.expense_date || '').slice(0, 7);
    const expensePayload = {
      category,
      amount,
      expense_date: expenseDate,
      method: form.method || 'cash',
      reference: form.reference.trim(),
      note: form.note.trim(),
      monthly_expense_id: form.monthly_expense_id || null,
      billing_month: form.monthly_expense_id
        ? editedMonthChanged
          ? expenseDate.slice(0, 7)
          : form.billing_month || expenseDate.slice(0, 7)
        : null,
    };
    if (editing) {
      updateExpense.mutate({ id: editing.id, payload: expensePayload });
      return;
    }

    let monthlyPayload = null;
    if (form.saveAsMonthly && !form.monthly_expense_id) {
      const dueDayNum = Math.min(31, Math.max(1, Math.round(Number(form.monthlyDueDay) || 1)));
      monthlyPayload = {
        title: form.monthlyTitle.trim() || form.note.trim() || `${category} (Monthly)`,
        category,
        amount,
        due_day: dueDayNum,
        method: form.method || 'cash',
        reference: form.reference.trim(),
        note: form.note.trim(),
        active: true,
      };
    }
    createExpense.mutate({ expensePayload, monthlyPayload });
  };

  const exportExpensesCsv = () => {
    const rows = expensesQ.data || [];
    if (!rows.length) {
      toast.info(t.common.empty);
      return;
    }
    downloadCsv('expenses.csv', [
      ['Date', 'Category', 'Method', 'Amount (BDT)', 'Reference', 'Note', 'Added by'],
      ...rows.map((r) => [
        r.expense_date || formatDhaka(r.created_at, 'yyyy-MM-dd'),
        r.category,
        r.method || 'cash',
        fromPaisa(r.amount),
        r.reference || '',
        r.note || '',
        r.created_by_name || '',
      ]),
    ]);
  };

  const hasFilters = Boolean(q || categoryFilter || methodFilter || expFrom || expTo);
  const filteredExpenses = expensesQ.data || [];
  const expTotal = filteredExpenses.length;
  const safeExpPage = Math.min(expPage, Math.max(1, Math.ceil(expTotal / expPageSize)));
  const pagedExpenses = filteredExpenses.slice(
    (safeExpPage - 1) * expPageSize,
    safeExpPage * expPageSize,
  );

  const cashEntries = useMemo(() => cashbookQ.data?.entries || [], [cashbookQ.data]);
  const cashTotal = cashEntries.length;
  const safeCashPage = Math.min(cashPage, Math.max(1, Math.ceil(cashTotal / cashPageSize)));
  const pagedCashEntries = cashEntries.slice(
    (safeCashPage - 1) * cashPageSize,
    safeCashPage * cashPageSize,
  );
  const cashSummary = useMemo(() => {
    const totalIn = cashEntries
      .filter((e) => e.type === 'in')
      .reduce((s, e) => s + (e.amount || 0), 0);
    const totalOut = cashEntries
      .filter((e) => e.type !== 'in')
      .reduce((s, e) => s + (e.amount || 0), 0);
    return { totalIn, totalOut };
  }, [cashEntries]);

  const expenseColumns = [
    {
      id: 'index',
      header: '#',
      cell: ({ row }) => (
        <span className="text-slate-400">{(safeExpPage - 1) * expPageSize + row.index + 1}</span>
      ),
    },
    {
      accessorKey: 'expense_date',
      header: t.common.date,
      cell: ({ row }) =>
        row.original.expense_date || formatDhaka(row.original.created_at, 'dd MMM yyyy'),
    },
    {
      accessorKey: 'category',
      header: t.accounting.category,
      cell: ({ row, getValue }) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={categoryTone(getValue())}>{getValue()}</Badge>
          {row.original.monthly_expense_id ? (
            <Badge tone="blue" className="gap-1">
              <Repeat className="h-3 w-3" />
              Monthly
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      accessorKey: 'method',
      header: t.pos.paymentMethod,
      cell: ({ getValue }) => (
        <span className="font-medium text-slate-700">{paymentMethodLabel(getValue())}</span>
      ),
    },
    {
      accessorKey: 'note',
      header: t.common.notes,
      cell: ({ row }) => (
        <div className="max-w-xs">
          <p className="truncate text-slate-700">{row.original.note || '—'}</p>
          {row.original.reference ? (
            <p className="text-xs text-slate-400">Ref: {row.original.reference}</p>
          ) : null}
        </div>
      ),
    },
    {
      accessorKey: 'amount',
      header: t.accounting.amount,
      cell: ({ getValue }) => (
        <span className="font-semibold text-rose-600">-{formatTaka(getValue())}</span>
      ),
    },
    {
      accessorKey: 'created_by_name',
      header: 'Added by',
      cell: ({ getValue }) => <span className="text-slate-500">{getValue() || '—'}</span>,
    },
    {
      id: 'actions',
      header: t.common.actions,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            className="h-8 gap-1 px-2 text-emerald-700"
            onClick={() => openModal(row.original)}
          >
            <Pencil className="h-3.5 w-3.5" />
            {t.common.edit}
          </Button>
          <Button
            variant="ghost"
            className="h-8 gap-1 px-2 text-rose-600 hover:bg-rose-50"
            disabled={deleteExpense.isPending}
            onClick={() => deleteExpense.mutate(row.original.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t.common.delete}
          </Button>
        </div>
      ),
    },
  ];

  const cashColumns = [
    {
      accessorKey: 'created_at',
      header: t.common.date,
      cell: ({ getValue }) => <span className="text-slate-600">{formatDhaka(getValue())}</span>,
    },
    {
      accessorKey: 'type',
      header: t.common.status,
      cell: ({ getValue }) => {
        const isIn = getValue() === 'in';
        return <Badge tone={isIn ? 'green' : 'red'}>{isIn ? 'Cash In' : 'Cash Out'}</Badge>;
      },
    },
    {
      accessorKey: 'category',
      header: 'Type',
      cell: ({ getValue }) => (
        <span className="font-medium capitalize text-slate-700">
          {String(getValue() || '').replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      accessorKey: 'method',
      header: t.pos.paymentMethod,
      cell: ({ getValue }) => (
        <span className="font-medium capitalize text-slate-700">{getValue() || 'cash'}</span>
      ),
    },
    {
      accessorKey: 'amount',
      header: t.accounting.amount,
      cell: ({ row }) => (
        <span
          className={
            row.original.type === 'in'
              ? 'font-semibold text-emerald-600'
              : 'font-semibold text-rose-600'
          }
        >
          {row.original.type === 'in' ? '+' : '-'}
          {formatTaka(row.original.amount)}
        </span>
      ),
    },
    { accessorKey: 'note', header: t.common.notes },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.accounting.title}
        subtitle="Track all shop expenses, recurring monthly bills, and cashbook entries."
        actions={
          tab === 'expenses' ? (
            <>
              <Button
                variant="secondary"
                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                onClick={exportExpensesCsv}
              >
                <Download className="h-4 w-4" />
                {t.common.export}
              </Button>
              <Button onClick={() => openModal()}>
                <Plus className="h-4 w-4" />
                {t.accounting.addExpense}
              </Button>
            </>
          ) : tab === 'monthly' ? (
            <Button onClick={() => openMonthlyModal()}>
              <Plus className="h-4 w-4" />
              {t.accounting.addMonthlyExpense}
            </Button>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
        {[
          { id: 'expenses', label: t.accounting.expenses },
          {
            id: 'monthly',
            label: t.accounting.monthlyExpenses,
            badge: pendingCurrentMonth.length,
          },
          { id: 'cashbook', label: t.accounting.cashbook },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setSearchParams(item.id === 'expenses' ? {} : { tab: item.id }, { replace: true });
            }}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition',
              tab === item.id
                ? 'bg-brand-500 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50',
            )}
          >
            <span>{item.label}</span>
            {item.badge ? (
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-xs font-semibold',
                  tab === item.id
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 text-amber-800',
                )}
              >
                {item.badge} due
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === 'expenses' ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StockStatCard
              label="Today's Expenses"
              value={formatTaka(stats.todayTotal)}
              icon={Receipt}
              tone="rose"
            />
            <StockStatCard
              label="This Month"
              value={formatTaka(stats.monthTotal)}
              icon={CalendarDays}
              tone="amber"
            />
            <StockStatCard
              label={hasFilters ? 'Filtered Total' : 'Total Expenses'}
              value={formatTaka(hasFilters ? filteredTotal : stats.allTotal)}
              icon={Wallet}
              tone="blue"
            />
            <StockStatCard
              label="Top Category"
              value={stats.top ? stats.top.name : '—'}
              percent={stats.top ? stats.topPct : undefined}
              icon={Tag}
              tone="green"
            />
          </div>

          {pendingCurrentMonth.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-900">
                  <Repeat className="h-4 w-4 text-amber-700" />
                  <span>
                    {pendingCurrentMonth.length} monthly{' '}
                    {pendingCurrentMonth.length === 1 ? 'expense' : 'expenses'} pending for{' '}
                    {formatMonthLabel(currentMonth)}:
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {pendingCurrentMonth.slice(0, 3).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => openModal(null, tpl, currentMonth)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-brand-300 hover:text-brand-700"
                    >
                      <Plus className="h-3 w-3 text-brand-600" />
                      <span>{tpl.title}</span>
                      <span className="text-slate-400">· {formatTaka(tpl.amount)}</span>
                    </button>
                  ))}
                </div>
              </div>
              <Button
                variant="secondary"
                className="h-8 shrink-0 border-amber-200 bg-white px-3 text-xs text-amber-900 hover:bg-amber-100/60"
                onClick={() => setTab('monthly')}
              >
                Manage monthly bills
              </Button>
            </div>
          ) : null}

          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[12rem] flex-1 basis-[14rem]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className="input h-10 pl-10"
                  placeholder="Search category, note or reference…"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setExpPage(1);
                  }}
                  aria-label={t.common.search}
                />
              </div>
              <select
                className="input h-10 w-auto min-w-[9rem] shrink-0"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setExpPage(1);
                }}
                aria-label={t.accounting.category}
              >
                <option value="">All categories</option>
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                className="input h-10 w-auto min-w-[8.5rem] shrink-0"
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value);
                  setExpPage(1);
                }}
                aria-label={t.pos.paymentMethod}
              >
                <option value="">All methods</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <div className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
                <CalendarDays className="h-4 w-4 shrink-0 text-brand-600" />
                <input
                  type="date"
                  className="h-8 w-[8.5rem] border-0 bg-transparent text-sm text-slate-700 outline-none"
                  value={expFrom}
                  onChange={(e) => {
                    setExpFrom(e.target.value);
                    setExpPage(1);
                  }}
                  aria-label={t.common.from}
                />
                <span className="text-xs font-medium text-slate-400">to</span>
                <input
                  type="date"
                  className="h-8 w-[8.5rem] border-0 bg-transparent text-sm text-slate-700 outline-none"
                  value={expTo}
                  onChange={(e) => {
                    setExpTo(e.target.value);
                    setExpPage(1);
                  }}
                  aria-label={t.common.to}
                />
              </div>
              {hasFilters ? (
                <Button
                  variant="secondary"
                  className="h-10 shrink-0"
                  onClick={() => {
                    setQ('');
                    setCategoryFilter('');
                    setMethodFilter('');
                    setExpFrom('');
                    setExpTo('');
                    setExpPage(1);
                  }}
                >
                  Clear
                </Button>
              ) : null}
            </div>
          </div>

          <DataTable
            columns={expenseColumns}
            data={pagedExpenses}
            isLoading={expensesQ.isLoading}
            isError={expensesQ.isError}
            onRetry={expensesQ.refetch}
            pagination={{
              page: safeExpPage,
              pageSize: expPageSize,
              total: expTotal,
              onPageChange: setExpPage,
            }}
          />
        </>
      ) : tab === 'monthly' ? (
        <MonthlyExpensesTab
          items={monthlyExpensesQ.data || []}
          isLoading={monthlyExpensesQ.isLoading}
          isError={monthlyExpensesQ.isError}
          onRetry={monthlyExpensesQ.refetch}
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          onEditTemplate={(tpl) => openMonthlyModal(tpl)}
          onDeleteTemplate={(id) => deleteMonthly.mutate(id)}
          onToggleActive={handleToggleMonthlyActive}
          onRecordExpense={(tpl) => openModal(null, tpl, selectedMonth)}
          isDeleting={deleteMonthly.isPending}
          isToggling={updateMonthly.isPending}
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StockStatCard
              label="Total Cash In"
              value={formatTaka(cashSummary.totalIn)}
              icon={ArrowDownLeft}
              tone="green"
            />
            <StockStatCard
              label="Total Cash Out"
              value={formatTaka(cashSummary.totalOut)}
              icon={ArrowUpRight}
              tone="rose"
            />
            <StockStatCard
              label="Net Balance"
              value={formatTaka(cashbookQ.data?.balance || 0)}
              icon={Wallet}
              tone="blue"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex-nowrap">
                  <CalendarDays className="h-4 w-4 shrink-0 text-brand-600" />
                  <input
                    type="date"
                    className="h-8 min-w-0 flex-1 border-0 bg-transparent text-xs text-slate-700 outline-none sm:w-[8.5rem] sm:flex-none sm:text-sm"
                    value={from}
                    onChange={(e) => {
                      setFrom(e.target.value);
                      setCashPage(1);
                    }}
                    aria-label={t.common.from}
                  />
                  <span className="text-xs font-medium text-slate-400">to</span>
                  <input
                    type="date"
                    className="h-8 min-w-0 flex-1 border-0 bg-transparent text-xs text-slate-700 outline-none sm:w-[8.5rem] sm:flex-none sm:text-sm"
                    value={to}
                    onChange={(e) => {
                      setTo(e.target.value);
                      setCashPage(1);
                    }}
                    aria-label={t.common.to}
                  />
                </div>
                {from ? (
                  <Button
                    variant="secondary"
                    className="h-10 shrink-0"
                    onClick={() => {
                      setFrom('');
                      setTo(todayDhaka());
                      setCashPage(1);
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {cashTotal} {cashTotal === 1 ? 'entry' : 'entries'}
              </span>
            </div>
          </div>
          <DataTable
            columns={cashColumns}
            data={pagedCashEntries}
            isLoading={cashbookQ.isLoading}
            isError={cashbookQ.isError}
            onRetry={cashbookQ.refetch}
            pagination={{
              page: safeCashPage,
              pageSize: cashPageSize,
              total: cashTotal,
              onPageChange: setCashPage,
            }}
          />
        </>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={
          editing
            ? 'Edit Expense'
            : form.monthly_expense_id
              ? `Record Monthly Expense (${formatMonthLabel(form.billing_month || currentMonth)})`
              : t.accounting.addExpense
        }
      >
        <form className="space-y-3" onSubmit={handleSubmit}>
          {!editing && activeMonthlyTemplates.length > 0 && !form.saveAsMonthly ? (
            <Select
              label="Load from saved monthly expense (optional)"
              value={form.monthly_expense_id || ''}
              onChange={(e) => handleTemplateQuickFill(e.target.value)}
            >
              <option value="">— Enter one-time expense —</option>
              {activeMonthlyTemplates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.title} · {formatTaka(tpl.amount)}
                  {tpl.is_paid_for_month ? ' (Already recorded this month)' : ''}
                </option>
              ))}
            </Select>
          ) : null}

          <Select
            label={`${t.accounting.category} *`}
            value={form.categoryChoice}
            onChange={(e) => setForm((s) => ({ ...s, categoryChoice: e.target.value }))}
          >
            {PRESET_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="__custom__">Custom category…</option>
          </Select>

          {form.categoryChoice === '__custom__' ? (
            <Input
              label="Custom category name *"
              value={form.customCategory}
              onChange={(e) => setForm((s) => ({ ...s, customCategory: e.target.value }))}
              placeholder="e.g. Internet, Packaging"
              required
            />
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label={`${t.accounting.amount} (৳) *`}
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm((s) => ({ ...s, amount: e.target.value }))}
              required
            />
            <Input
              label={`${t.common.date} *`}
              type="date"
              value={form.expense_date}
              onChange={(e) => setForm((s) => ({ ...s, expense_date: e.target.value }))}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label={t.pos.paymentMethod}
              value={form.method}
              onChange={(e) => setForm((s) => ({ ...s, method: e.target.value }))}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
            <Input
              label="Reference / Voucher"
              value={form.reference}
              onChange={(e) => setForm((s) => ({ ...s, reference: e.target.value }))}
              placeholder="Optional"
            />
          </div>

          <Input
            label={t.common.notes}
            value={form.note}
            onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
            placeholder="Optional description"
          />

          {!editing && !form.monthly_expense_id ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  checked={form.saveAsMonthly}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, saveAsMonthly: e.target.checked }))
                  }
                />
                Also save as a monthly recurring expense (e.g. rent, utility bill)
              </label>

              {form.saveAsMonthly ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Monthly Expense Name"
                    value={form.monthlyTitle}
                    onChange={(e) => setForm((s) => ({ ...s, monthlyTitle: e.target.value }))}
                    placeholder={form.note || `${form.categoryChoice} (Monthly)`}
                  />
                  <Input
                    label="Due Day of Month (1–31)"
                    type="number"
                    min="1"
                    max="31"
                    value={form.monthlyDueDay}
                    onChange={(e) => setForm((s) => ({ ...s, monthlyDueDay: e.target.value }))}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              type="submit"
              disabled={createExpense.isPending || updateExpense.isPending}
            >
              {t.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <MonthlyExpenseModal
        open={monthlyModalOpen}
        onClose={() => setMonthlyModalOpen(false)}
        editing={editingMonthly}
        onSave={handleSaveMonthly}
        isPending={createMonthly.isPending || updateMonthly.isPending}
      />
    </div>
  );
}
