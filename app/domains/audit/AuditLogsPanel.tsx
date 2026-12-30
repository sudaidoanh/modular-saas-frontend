import { Search } from "lucide-react";
import { AUDIT_ACTIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { AuditLog } from "~/core/schemas";

function formatTimestamp(iso: string): string {
  return iso.replace("T", " ").slice(0, 19);
}

interface AuditLogsPanelProps {
  logs: AuditLog[];
  logsTotal: number;
  logsPage: number;
  logsTotalPages: number;
  searchQuery: string;
  actionFilter: string;
  onSearchQueryChange: (value: string) => void;
  onActionFilterChange: (value: string) => void;
  onPageChange: (nextPage: number) => void;
}

export function AuditLogsPanel({
  logs,
  logsTotal,
  logsPage,
  logsTotalPages,
  searchQuery,
  actionFilter,
  onSearchQueryChange,
  onActionFilterChange,
  onPageChange,
}: AuditLogsPanelProps) {
  const { t } = useLocale();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            data-testid="audit-logs-search"
            aria-label={t.searchPlaceholder}
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="w-64 rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400"
          />
        </div>
        <select
          data-testid="audit-action-filter"
          aria-label={t.auditAllActions}
          value={actionFilter}
          onChange={(e) => onActionFilterChange(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800"
        >
          <option value="">{t.auditAllActions}</option>
          {AUDIT_ACTIONS.map((action) => (
            <option key={action} value={action}>
              {action}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3 font-medium">{t.auditColTimestamp}</th>
              <th className="px-4 py-3 font-medium">{t.auditColAction}</th>
              <th className="px-4 py-3 font-medium">{t.auditColActor}</th>
              <th className="px-4 py-3 font-medium">{t.auditColBranch}</th>
              <th className="px-4 py-3 font-medium">{t.auditColResource}</th>
              <th className="px-4 py-3 font-medium">{t.auditColMetadata}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                  {t.auditNoLogs}
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const metaJson = JSON.stringify(log.metadata);
                return (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-stone-600">
                      {formatTimestamp(log.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-800">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-stone-900">{log.actor_email}</div>
                      <span className="inline-block rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-stone-600">
                        {log.actor_role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-700">{log.branch_name || "—"}</td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <div className="font-semibold text-stone-800">{log.resource_type}</div>
                      <div className="text-stone-500">{log.resource_id}</div>
                    </td>
                    <td className="px-4 py-3">
                      <code
                        title={metaJson}
                        className="block max-w-[240px] truncate rounded bg-stone-50 px-2 py-1 font-mono text-[11px] text-stone-700"
                      >
                        {metaJson}
                      </code>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-600">
          <span data-testid="audit-logs-pagination-summary" className="font-mono text-[11px]">
            {t.paginationTotal}: {logsTotal} · {logsPage} / {logsTotalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="audit-logs-pagination-prev"
              disabled={logsPage <= 1}
              onClick={() => onPageChange(Math.max(1, logsPage - 1))}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
            >
              {t.paginationPrev}
            </button>
            <button
              type="button"
              data-testid="audit-logs-pagination-next"
              disabled={logsPage >= logsTotalPages}
              onClick={() => onPageChange(Math.min(logsTotalPages, logsPage + 1))}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
            >
              {t.paginationNext}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
