import { Database, Lock, RefreshCw, ScrollText } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TraceDataResponse, TraceLogsResponse } from "~/core/schemas";

interface MaintenanceInspectorPanelProps {
  activeModule: string | null;
  inspectorTab: "data" | "logs";
  loading: boolean;
  traceData: TraceDataResponse | null;
  traceLogs: TraceLogsResponse | null;
  onTabChange: (tab: "data" | "logs") => void;
  onRefresh: () => void;
}

export function MaintenanceInspectorPanel({
  activeModule,
  inspectorTab,
  loading,
  traceData,
  traceLogs,
  onTabChange,
  onRefresh,
}: MaintenanceInspectorPanelProps) {
  const { t } = useLocale();
  const isReadOnlyVerified =
    inspectorTab === "data"
      ? Boolean(traceData?.read_only_transaction)
      : Boolean(traceLogs?.read_only_transaction);

  return (
    <section
      data-testid="maintenance-inspector-panel"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-stone-900">
              {t.maintInspectorTitle}
              {activeModule ? ` — ${activeModule}` : ""}
            </h2>
            {isReadOnlyVerified && (
              <span
                data-testid="readonly-tx-proof-badge"
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800 ring-1 ring-emerald-200"
              >
                <Lock className="h-3 w-3" />
                {t.maintInspectorBadge}
              </span>
            )}
          </div>
          {isReadOnlyVerified && (
            <p className="mt-1 text-xs text-emerald-700">{t.maintInspectorReadOnlyProof}</p>
          )}
        </div>
        {activeModule && (
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => onTabChange("data")}
                data-testid="inspector-tab-data"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
                  inspectorTab === "data"
                    ? "bg-stone-900 text-white"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                {t.maintInspectorTabData}
              </button>
              <button
                type="button"
                onClick={() => onTabChange("logs")}
                data-testid="inspector-tab-logs"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
                  inspectorTab === "logs"
                    ? "bg-stone-900 text-white"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <ScrollText className="h-3.5 w-3.5" />
                {t.maintInspectorTabLogs}
              </button>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {t.refresh}
            </button>
          </div>
        )}
      </div>

      {!activeModule ? (
        <p className="rounded-lg border border-dashed border-stone-200 p-6 text-center text-xs text-stone-500">
          {t.maintInspectorSelectPrompt}
        </p>
      ) : loading ? (
        <p className="p-4 text-xs text-stone-500">Loading...</p>
      ) : inspectorTab === "data" ? (
        <div className="space-y-3" data-testid="inspector-data-view">
          {(traceData?.tables ?? []).map((table) => (
            <div
              key={table.table_name}
              data-testid={`trace-table-${table.table_name}`}
              className="rounded-lg border border-stone-200 bg-stone-50 p-3"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-stone-900">
                  {table.table_name}
                </span>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-stone-600 ring-1 ring-stone-200">
                  {table.row_count} {t.maintInspectorRowsLabel}
                </span>
              </div>
              {table.sample_rows.length === 0 ? (
                <p className="text-[11px] text-stone-500">{t.maintInspectorEmptyRows}</p>
              ) : (
                <pre className="max-h-60 overflow-auto rounded bg-stone-900 p-3 font-mono text-[11px] text-emerald-200">
                  {JSON.stringify(table.sample_rows, null, 2)}
                </pre>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2" data-testid="inspector-logs-view">
          <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
            <h3 className="mb-2 text-xs font-bold text-stone-900">
              {t.maintInspectorAuditLogsHeading} ({traceLogs?.audit_logs.length ?? 0})
            </h3>
            {!traceLogs || traceLogs.audit_logs.length === 0 ? (
              <p className="text-[11px] text-stone-500">{t.maintInspectorNoLogs}</p>
            ) : (
              <pre className="max-h-64 overflow-auto rounded bg-stone-900 p-3 font-mono text-[11px] text-stone-200">
                {JSON.stringify(traceLogs.audit_logs, null, 2)}
              </pre>
            )}
          </div>
          <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
            <h3 className="mb-2 text-xs font-bold text-stone-900">
              {t.maintInspectorOutboxHeading} ({traceLogs?.outbox_events.length ?? 0})
            </h3>
            {!traceLogs || traceLogs.outbox_events.length === 0 ? (
              <p className="text-[11px] text-stone-500">{t.maintInspectorNoLogs}</p>
            ) : (
              <pre className="max-h-64 overflow-auto rounded bg-stone-900 p-3 font-mono text-[11px] text-amber-200">
                {JSON.stringify(traceLogs.outbox_events, null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
