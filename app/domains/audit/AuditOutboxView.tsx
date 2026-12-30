import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { RefreshCw, ScrollText, Search, Send, ShieldAlert } from "lucide-react";
import { auditApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { AUDIT_ACTIONS, OUTBOX_STATUSES, PAGINATION, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { AuditLog, OutboxEvent } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

type AuditTab = "logs" | "outbox";

function formatTimestamp(iso: string): string {
  return iso.replace("T", " ").slice(0, 19);
}

function outboxStatusBadgeClass(status: string): string {
  if (status === "sent") return "bg-emerald-50 text-emerald-800";
  if (status === "pending") return "bg-amber-50 text-amber-800";
  if (status === "dead_lettered") return "bg-red-50 text-red-700";
  return "bg-stone-100 text-stone-700";
}

export function AuditOutboxView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard } = useOutletContext<AdminOutletContext>();
  const canInspect = dashboard.actor.permissions.includes(PERMISSIONS.ISOLATION_INSPECT);
  const isCompanyWide = dashboard.actor.branch_scope_id === null;

  const [activeTab, setActiveTab] = useState<AuditTab>("logs");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const effectiveTab: AuditTab = isCompanyWide ? activeTab : "logs";

  // Audit Logs state
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [logsPage, setLogsPage] = useState(1);

  // Transactional Outbox state
  const [outboxEvents, setOutboxEvents] = useState<OutboxEvent[]>([]);
  const [outboxTotal, setOutboxTotal] = useState(0);
  const [outboxStatusFilter, setOutboxStatusFilter] = useState("");
  const [outboxPage, setOutboxPage] = useState(1);
  const [relayBusy, setRelayBusy] = useState(false);

  const fetchLogs = useCallback(async () => {
    if (!token || !canInspect) return null;
    return auditApi.listLogsPaged(token, {
      q: searchQuery.trim() || undefined,
      action: actionFilter || undefined,
      page: logsPage,
      pageSize: PAGINATION.DEFAULT_PAGE_SIZE,
    });
  }, [token, canInspect, searchQuery, actionFilter, logsPage]);

  const fetchOutbox = useCallback(async () => {
    if (!token || !canInspect || !isCompanyWide) return null;
    return auditApi.listOutbox(token, {
      status: outboxStatusFilter || undefined,
      page: outboxPage,
      pageSize: PAGINATION.DEFAULT_PAGE_SIZE,
    });
  }, [token, canInspect, isCompanyWide, outboxStatusFilter, outboxPage]);

  useEffect(() => {
    if (!isCompanyWide && activeTab === "outbox") {
      setActiveTab("logs");
      setNotice("");
    }
  }, [isCompanyWide, activeTab]);

  useEffect(() => {
    if (!canInspect || effectiveTab !== "logs") return;
    let cancelled = false;
    setError("");
    fetchLogs()
      .then((result) => {
        if (cancelled || !result) return;
        setLogs(result.items);
        setLogsTotal(result.total);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : t.auditLoadFailed);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [canInspect, effectiveTab, fetchLogs, t.auditLoadFailed]);

  useEffect(() => {
    if (!canInspect || !isCompanyWide || effectiveTab !== "outbox") return;
    let cancelled = false;
    setError("");
    fetchOutbox()
      .then((result) => {
        if (cancelled || !result) return;
        setOutboxEvents(result.items);
        setOutboxTotal(result.total);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : t.auditLoadFailed);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [canInspect, isCompanyWide, effectiveTab, fetchOutbox, t.auditLoadFailed]);

  function handleTabChange(nextTab: AuditTab) {
    if (nextTab === "outbox" && !isCompanyWide) return;
    setActiveTab(nextTab);
    setNotice("");
    setError("");
  }

  async function handleRelayOutbox() {
    if (!token || !canInspect || !isCompanyWide) return;
    setRelayBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await auditApi.relayOutbox(token);
      setNotice(
        `${t.auditRelaySummaryRelayed}: ${res.relayed_count} / ${t.auditRelaySummaryFailed}: ${res.failed_count} / ${t.auditRelaySummaryDeadLettered}: ${res.dead_lettered_count}`
      );
      const result = await fetchOutbox();
      if (result) {
        setOutboxEvents(result.items);
        setOutboxTotal(result.total);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t.auditRelayFailed);
    } finally {
      setRelayBusy(false);
    }
  }

  async function handleRefresh() {
    setError("");
    try {
      if (effectiveTab === "logs") {
        const result = await fetchLogs();
        if (result) {
          setLogs(result.items);
          setLogsTotal(result.total);
        }
      } else if (isCompanyWide) {
        const result = await fetchOutbox();
        if (result) {
          setOutboxEvents(result.items);
          setOutboxTotal(result.total);
        }
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t.auditLoadFailed);
    }
  }

  if (!canInspect) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.auditTitle}</h1>
          <p className="text-xs text-stone-500">{t.auditSubtitle}</p>
        </div>
        <div
          data-testid="audit-permission-denied"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-950"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            {t.auditPermissionRequiredPrefix}{" "}
            <span className="font-mono font-semibold">{PERMISSIONS.ISOLATION_INSPECT}</span>{" "}
            {t.auditPermissionRequiredSuffix}
          </p>
        </div>
      </div>
    );
  }

  const logsTotalPages = Math.max(1, Math.ceil(logsTotal / PAGINATION.DEFAULT_PAGE_SIZE));
  const outboxTotalPages = Math.max(1, Math.ceil(outboxTotal / PAGINATION.DEFAULT_PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <ScrollText className="h-6 w-6 text-teal-700" />
            {t.auditTitle}
          </h1>
          <p className="text-xs text-stone-500">{t.auditSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
        >
          <RefreshCw className="h-3.5 w-3.5" /> {t.refresh}
        </button>
      </div>

      <div
        role="tablist"
        aria-label={t.auditTitle}
        className="flex flex-wrap gap-2 border-b border-stone-200 pb-2"
      >
        <button
          type="button"
          role="tab"
          data-testid="audit-tab-logs"
          aria-selected={effectiveTab === "logs"}
          onClick={() => handleTabChange("logs")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            effectiveTab === "logs"
              ? "bg-stone-900 text-white"
              : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
          }`}
        >
          {t.auditTabLogs}
        </button>
        {isCompanyWide && (
          <button
            type="button"
            role="tab"
            data-testid="audit-tab-outbox"
            aria-selected={effectiveTab === "outbox"}
            onClick={() => handleTabChange("outbox")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              effectiveTab === "outbox"
                ? "bg-stone-900 text-white"
                : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            {t.auditTabOutbox}
          </button>
        )}
      </div>

      {notice && (
        <div
          data-testid="audit-notice"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
        >
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {effectiveTab === "logs" && (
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
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setLogsPage(1);
                }}
                className="w-64 rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400"
              />
            </div>
            <select
              data-testid="audit-action-filter"
              aria-label={t.auditAllActions}
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setLogsPage(1);
              }}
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
                            className="block max-w-xs truncate rounded bg-stone-50 px-2 py-1 font-mono text-[11px] text-stone-700"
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
                  onClick={() => setLogsPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                >
                  {t.paginationPrev}
                </button>
                <button
                  type="button"
                  data-testid="audit-logs-pagination-next"
                  disabled={logsPage >= logsTotalPages}
                  onClick={() => setLogsPage((p) => Math.min(logsTotalPages, p + 1))}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                >
                  {t.paginationNext}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isCompanyWide && effectiveTab === "outbox" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              data-testid="outbox-status-filter"
              aria-label={t.allStatuses}
              value={outboxStatusFilter}
              onChange={(e) => {
                setOutboxStatusFilter(e.target.value);
                setOutboxPage(1);
              }}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800"
            >
              <option value="">{t.allStatuses}</option>
              {OUTBOX_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="button"
              data-testid="outbox-relay-btn"
              disabled={relayBusy}
              onClick={handleRelayOutbox}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {t.auditRelayBtn}
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">{t.outboxColCreated}</th>
                  <th className="px-4 py-3 font-medium">{t.outboxColEventType}</th>
                  <th className="px-4 py-3 font-medium">{t.outboxColAggregate}</th>
                  <th className="px-4 py-3 font-medium">{t.outboxColStatus}</th>
                  <th className="px-4 py-3 font-medium">{t.outboxColAttempts}</th>
                  <th className="px-4 py-3 font-medium">{t.outboxColLastError}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {outboxEvents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                      {t.auditNoOutbox}
                    </td>
                  </tr>
                ) : (
                  outboxEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-stone-600">
                        {formatTimestamp(ev.created_at)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-stone-900">
                        {ev.event_type}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        <div className="font-medium text-stone-800">{ev.aggregate_type}</div>
                        <div className="text-stone-500">{ev.aggregate_id}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          data-testid={`outbox-status-${ev.id}`}
                          className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${outboxStatusBadgeClass(
                            ev.status
                          )}`}
                        >
                          {ev.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-stone-700">
                        {ev.attempts} / {ev.max_attempts}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-red-700">
                        {ev.last_error || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-600">
              <span data-testid="outbox-pagination-summary" className="font-mono text-[11px]">
                {t.paginationTotal}: {outboxTotal} · {outboxPage} / {outboxTotalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="outbox-pagination-prev"
                  disabled={outboxPage <= 1}
                  onClick={() => setOutboxPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                >
                  {t.paginationPrev}
                </button>
                <button
                  type="button"
                  data-testid="outbox-pagination-next"
                  disabled={outboxPage >= outboxTotalPages}
                  onClick={() => setOutboxPage((p) => Math.min(outboxTotalPages, p + 1))}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                >
                  {t.paginationNext}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
