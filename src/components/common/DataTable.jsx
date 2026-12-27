import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { cn } from '@/lib/utils';
import { EmptyState } from './EmptyState';
import { Pagination } from './Pagination';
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
  pagination,
  className,
}) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
  });

  const showPagination = Boolean(pagination);
  const hasRows = data.length > 0;

  if (isLoading) {
    return (
      <div
        className={cn(
          'overflow-hidden rounded-xl border border-slate-200 bg-white',
          className,
        )}
      >
        <div className="space-y-2 p-4">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className={cn(
          'rounded-xl border border-rose-200 bg-white p-6 text-center text-sm text-rose-600',
          className,
        )}
      >
        {t.common.error}
        {onRetry ? (
          <button type="button" className="ml-2 underline" onClick={onRetry}>
            {t.common.retry}
          </button>
        ) : null}
      </div>
    );
  }

  if (!hasRows) {
    return (
      <div
        className={cn(
          'overflow-hidden rounded-xl border border-slate-200 bg-white',
          className,
        )}
      >
        <div className="p-6">
          <EmptyState title={emptyTitle || t.common.empty} />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm',
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="bg-brand-500 text-white">
                {hg.headers.map((header) => {
                  const canSort = header.column.columnDef.enableSorting !== false && onSort;
                  const id = header.column.id;
                  return (
                    <th
                      key={header.id}
                      className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold uppercase tracking-wide first:rounded-tl-xl last:rounded-tr-xl"
                    >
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
                className="border-t border-slate-100 bg-white hover:bg-slate-50/80"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="whitespace-nowrap px-4 py-4 align-middle text-slate-700">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showPagination ? (
        <div className="border-t border-slate-200 px-4 py-3">
          <Pagination
            page={pagination.page}
            pageSize={pagination.pageSize}
            total={pagination.total}
            onPageChange={pagination.onPageChange}
          />
        </div>
      ) : null}
    </div>
  );
}
