import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useReport } from '@/hooks/reports/useReports';
import { downloadCsv, formatDhaka, formatTaka, todayDhaka } from '@/lib/utils';
import { t } from '@/config/strings';

const TYPES = [
  { id: 'daily_sales', label: t.reports.dailySales },
  { id: 'monthly_sales', label: t.reports.monthlySales },
  { id: 'profit_loss', label: t.reports.profitLoss },
  { id: 'stock', label: t.reports.stockReport },
  { id: 'due', label: t.reports.dueReport },
  { id: 'top_products', label: t.reports.topProducts },
  { id: 'cashier_wise', label: t.reports.cashierWise },
];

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
      header: key,
      cell: ({ getValue }) => {
        const v = getValue();
        if (typeof v === 'number' && /amount|sales|revenue|profit|due|cost_value|sale_value|total/i.test(key)) {
          return formatTaka(v);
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
    <div>
      <PageHeader
        title={t.reports.title}
        actions={
          <Button variant="secondary" onClick={exportCsv}>
            {t.common.export}
          </Button>
        }
      />
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <Select label="Report" value={type} onChange={(e) => setType(e.target.value)}>
          {TYPES.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </Select>
        <Input type="date" label={t.common.from} value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input type="date" label={t.common.to} value={to} onChange={(e) => setTo(e.target.value)} />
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
