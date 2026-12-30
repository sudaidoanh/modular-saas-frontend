import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { Alert, Button, Code, Group, Stack, Tabs, Text, Title } from "@mantine/core";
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
      <Stack gap="md">
        <div>
          <Title order={1} size="h2">
            {t.auditTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.auditSubtitle}
          </Text>
        </div>
        <Alert
          data-testid="audit-permission-denied"
          color="yellow"
          variant="light"
          radius="md"
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
        >
          <Text size="xs">
            {t.auditPermissionRequiredPrefix} <Code fw={600}>{PERMISSIONS.ISOLATION_INSPECT}</Code>{" "}
            {t.auditPermissionRequiredSuffix}
          </Text>
        </Alert>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
        <div>
          <Group gap="xs" wrap="nowrap">
            <ScrollText className="h-6 w-6 shrink-0 text-teal-600" aria-hidden="true" />
            <Title order={1} size="h2">
              {t.auditTitle}
            </Title>
          </Group>
          <Text size="xs" c="dimmed">
            {t.auditSubtitle}
          </Text>
        </div>
        <Button
          type="button"
          variant="default"
          size="xs"
          leftSection={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={handleRefresh}
        >
          {t.refresh}
        </Button>
      </Group>

      <Tabs
        keepMounted={false}
        value={effectiveTab}
        onChange={(next) => {
          if (next === "logs" || next === "outbox") {
            handleTabChange(next);
          }
        }}
      >
        <Tabs.List aria-label={t.auditTitle} mb="md">
          <Tabs.Tab value="logs" data-testid="audit-tab-logs">
            {t.auditTabLogs}
          </Tabs.Tab>
          {isCompanyWide && (
            <Tabs.Tab value="outbox" data-testid="audit-tab-outbox">
              {t.auditTabOutbox}
            </Tabs.Tab>
          )}
        </Tabs.List>

        {notice && (
          <Alert data-testid="audit-notice" color="teal" variant="light" radius="md" mb="md">
            {notice}
          </Alert>
        )}
        {error && (
          <Alert color="red" variant="light" radius="md" mb="md">
            {error}
          </Alert>
        )}

        <Tabs.Panel value="logs">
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
        </Tabs.Panel>

        {isCompanyWide && (
          <Tabs.Panel value="outbox">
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
          </Tabs.Panel>
        )}
      </Tabs>
    </Stack>
  );
}
