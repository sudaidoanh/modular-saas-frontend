import { ChevronLeft, ChevronRight } from "lucide-react";
import { PAGINATION_LIMITS } from "../constants";
import { useLocale } from "../i18n/LocaleContext";

export interface PaginationBarProps {
  page: number;
  pageSize: number;
  total: number;
  maxPage?: number;
  pageSizeOptions?: readonly number[];
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
}

export function PaginationBar({
  page,
  pageSize,
  total,
  maxPage = PAGINATION_LIMITS.MAX_PAGE,
  pageSizeOptions = PAGINATION_LIMITS.PAGE_SIZE_OPTIONS,
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  const { t } = useLocale();
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.min(maxPage, Math.max(1, Math.ceil(total / safePageSize)));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const resolvedOptions = pageSizeOptions.includes(safePageSize)
    ? pageSizeOptions
    : [...pageSizeOptions, safePageSize].sort((a, b) => a - b);

  return (
    <nav
      aria-label="Pagination"
      data-testid="pagination-bar"
      className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-600 shadow-xs sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span data-testid="pagination-total" className="font-medium text-stone-700">
          {t.paginationTotal}: <strong className="font-semibold text-stone-900">{total}</strong>
        </span>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-stone-600">
            <span>{t.paginationPerPage}</span>
            <select
              aria-label={t.paginationPerPage}
              value={safePageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs font-medium text-stone-800 focus:border-teal-600 focus:outline-none"
            >
              {resolvedOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t.paginationPrev}
        </button>

        <span
          data-testid="pagination-page-indicator"
          className="min-w-[84px] text-center font-mono text-xs font-semibold text-stone-800"
        >
          {t.paginationPage} {currentPage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t.paginationNext}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
