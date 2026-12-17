import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { cn } from '@/lib/utils';
import { EmptyState } from './EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { t } from '@/config/strings';

export function DataTable({
  columns,
  data = [],
  isLoading,
  isError,
  onRetry,
  emptyTitle,
  onSort,
  sortBy,
  sortDir,
}) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-rose-200 p-6 text-center text-sm text-rose-600">
        {t.common.error}
        {onRetry ? (
          <button type="button" className="ml-2 underline" onClick={onRetry}>
            {t.common.retry}
          </button>
        ) : null}
      </div>
    );
  }

  if (!data.length) {
    return <EmptyState title={emptyTitle || t.common.empty} />;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((header) => {
                const canSort = header.column.columnDef.enableSorting !== false && onSort;
                const id = header.column.id;
                return (
                  <th key={header.id} className="whitespace-nowrap px-3 py-2 font-medium">
                    {canSort ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1"
                        onClick={() =>
                          onSort(
                            id,
                            sortBy === id && sortDir === 'asc' ? 'desc' : 'asc',
                          )
                        }
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sortBy === id ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className={cn(
                'border-t border-slate-100 dark:border-slate-800',
                'hover:bg-slate-50 dark:hover:bg-slate-800/50',
              )}
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-3 py-2 align-middle">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
