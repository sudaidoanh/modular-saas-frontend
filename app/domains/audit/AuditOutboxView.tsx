import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { RefreshCw, ScrollText, ShieldAlert } from "lucide-react";
import { auditApi, realtimeApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PAGINATION, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { AuditLog, OutboxEvent, OutboxQueueMetrics } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { AuditLogsPanel } from "./AuditLogsPanel";
import { OutboxEventsPanel } from "./OutboxEventsPanel";

type AuditTab = "logs" | "outbox";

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

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [logsPage, setLogsPage] = useState(1);
  const [logsPageSize, setLogsPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);

  const [outboxEvents, setOutboxEvents] = useState<OutboxEvent[]>([]);
  const [outboxTotal, setOutboxTotal] = useState(0);
  const [outboxStatusFilter, setOutboxStatusFilter] = useState("");
  const [outboxPage, setOutboxPage] = useState(1);
  const [outboxPageSize, setOutboxPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [outboxQueueMetrics, setOutboxQueueMetrics] = useState<OutboxQueueMetrics | null>(null);
  const [relayBusy, setRelayBusy] = useState(false);
  const [dispatchBusy, setDispatchBusy] = useState(false);

  const fetchLogs = useCallback(async () => {
    if (!token || !canInspect) return null;
    return auditApi.listLogsPaged(token, {
      q: searchQuery.trim() || undefined,
      action: actionFilter || undefined,
      page: logsPage,
      pageSize: logsPageSize,
    });
  }, [token, canInspect, searchQuery, actionFilter, logsPage, logsPageSize]);

  const fetchOutbox = useCallback(async () => {
    if (!token || !canInspect || !isCompanyWide) return null;
    return auditApi.listOutbox(token, {
      status: outboxStatusFilter || undefined,
      page: outboxPage,
      pageSize: outboxPageSize,
    });
  }, [token, canInspect, isCompanyWide, outboxStatusFilter, outboxPage, outboxPageSize]);

  const fetchQueueStatus = useCallback(async () => {
    if (!token || !canInspect || !isCompanyWide) return null;
    return realtimeApi.tenantOutboxQueueStatus(token).catch(() => null);
  }, [token, canInspect, isCompanyWide]);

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
    Promise.all([fetchOutbox(), fetchQueueStatus()])
      .then(([result, queueMetrics]) => {
        if (cancelled) return;
        if (result) {
          setOutboxEvents(result.items);
          setOutboxTotal(result.total);
        }
        if (queueMetrics) setOutboxQueueMetrics(queueMetrics);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : t.auditLoadFailed);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [canInspect, isCompanyWide, effectiveTab, fetchOutbox, fetchQueueStatus, t.auditLoadFailed]);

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
      const [result, queueMetrics] = await Promise.all([fetchOutbox(), fetchQueueStatus()]);
      if (result) {
        setOutboxEvents(result.items);
        setOutboxTotal(result.total);
      }
      if (queueMetrics) setOutboxQueueMetrics(queueMetrics);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t.auditRelayFailed);
    } finally {
      setRelayBusy(false);
    }
  }

  async function handleDispatchQueue() {
    if (!token || !canInspect || !isCompanyWide) return;
    setDispatchBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await realtimeApi.dispatchTenantOutbox(token);
      setOutboxQueueMetrics(res.queue_metrics);
      setNotice(`${t.outboxQueueDispatchedSummary}: ${res.dispatched_count}`);
      const result = await fetchOutbox();
      if (result) {
        setOutboxEvents(result.items);
        setOutboxTotal(result.total);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t.outboxQueueDispatchFailed);
    } finally {
      setDispatchBusy(false);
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
        const [result, queueMetrics] = await Promise.all([fetchOutbox(), fetchQueueStatus()]);
        if (result) {
          setOutboxEvents(result.items);
          setOutboxTotal(result.total);
        }
        setOutboxQueueMetrics(queueMetrics);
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
        <AuditLogsPanel
          logs={logs}
          logsTotal={logsTotal}
          logsPage={logsPage}
          logsPageSize={logsPageSize}
          searchQuery={searchQuery}
          actionFilter={actionFilter}
          onSearchQueryChange={(value) => {
            setSearchQuery(value);
            setLogsPage(1);
          }}
          onActionFilterChange={(value) => {
            setActionFilter(value);
            setLogsPage(1);
          }}
          onPageChange={setLogsPage}
          onPageSizeChange={(nextSize) => {
            setLogsPageSize(nextSize);
            setLogsPage(1);
          }}
        />
      )}

      {isCompanyWide && effectiveTab === "outbox" && (
        <OutboxEventsPanel
          outboxEvents={outboxEvents}
          outboxTotal={outboxTotal}
          outboxPage={outboxPage}
          outboxPageSize={outboxPageSize}
          outboxStatusFilter={outboxStatusFilter}
          relayBusy={relayBusy}
          queueMetrics={outboxQueueMetrics}
          dispatchBusy={dispatchBusy}
          onStatusFilterChange={(value) => {
            setOutboxStatusFilter(value);
            setOutboxPage(1);
          }}
          onRelayOutbox={handleRelayOutbox}
          onDispatchQueue={handleDispatchQueue}
          onPageChange={setOutboxPage}
          onPageSizeChange={(nextSize) => {
            setOutboxPageSize(nextSize);
            setOutboxPage(1);
          }}
        />
      )}
    </div>
  );
}
