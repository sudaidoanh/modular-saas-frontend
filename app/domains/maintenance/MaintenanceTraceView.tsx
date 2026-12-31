import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { Alert, Badge, Button, Group, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { RefreshCw, ShieldAlert, Wrench } from "lucide-react";
import { maintenanceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PHASE4C_DEFAULTS, PHASE4C_PERMISSIONS, PHASE4C_ROLES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  MaintenanceAccessRequest,
  MaintenanceTechnician,
  TraceDataResponse,
  TraceLogsResponse,
} from "~/core/schemas";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { MaintenanceInspectorPanel } from "./MaintenanceInspectorPanel";
import { MaintenanceRequestsPanel } from "./MaintenanceRequestsPanel";
import { MaintenanceTechniciansPanel } from "./MaintenanceTechniciansPanel";

export function MaintenanceTraceView() {
  const { dashboard, lastNotification } = useOutletContext<AdminOutletContext>();
  const { token } = useAuth();
  const { locale, t } = useLocale();

  const perms = new Set(dashboard.actor.permissions);
  const canManage = perms.has(PHASE4C_PERMISSIONS.MAINTENANCE_MANAGE);
  const canTrace = perms.has(PHASE4C_PERMISSIONS.MAINTENANCE_TRACE);
  const isTempTech = Boolean(
    dashboard.actor.is_temp_maintenance || dashboard.actor.role === PHASE4C_ROLES.MAINTENANCE_TECH
  );

  const [technicians, setTechnicians] = useState<MaintenanceTechnician[]>([]);
  const [requests, setRequests] = useState<MaintenanceAccessRequest[]>([]);
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<"data" | "logs">("data");
  const [traceData, setTraceData] = useState<TraceDataResponse | null>(null);
  const [traceLogs, setTraceLogs] = useState<TraceLogsResponse | null>(null);
  const [traceRequestIdFilter, setTraceRequestIdFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    if (!token) return;
    setError("");
    try {
      const [techList, reqList] = await Promise.all([
        canManage ? maintenanceApi.listTechnicians(token) : Promise.resolve([]),
        canTrace || canManage ? maintenanceApi.listRequests(token) : Promise.resolve([]),
      ]);
      setTechnicians(techList);
      setRequests(reqList);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    }
  }, [token, canManage, canTrace, t.auditLoadFailed]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (lastNotification?.event_type?.startsWith("maintenance.")) {
      void loadAll();
    }
  }, [lastNotification, loadAll]);

  const loadTraceForModule = useCallback(
    async (moduleCode: string, requestIdOverride?: string) => {
      if (!token) return;
      const reqId = (requestIdOverride ?? traceRequestIdFilter).trim();
      setActiveModule(moduleCode);
      setInspectLoading(true);
      setError("");
      try {
        const [dataRes, logsRes] = await Promise.all([
          maintenanceApi.traceData(token, moduleCode),
          maintenanceApi.traceLogs(
            token,
            moduleCode,
            PHASE4C_DEFAULTS.TRACE_LIMIT,
            reqId || undefined
          ),
        ]);
        setTraceData(dataRes);
        setTraceLogs(logsRes);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : t.auditLoadFailed);
      } finally {
        setInspectLoading(false);
      }
    },
    [token, traceRequestIdFilter, t.auditLoadFailed]
  );

  const loadTraceLogsForActiveModule = useCallback(
    async (nextRequestId: string) => {
      if (!token || !activeModule) return;
      const reqId = nextRequestId.trim();
      setTraceRequestIdFilter(reqId);
      setInspectLoading(true);
      setError("");
      try {
        const logsRes = await maintenanceApi.traceLogs(
          token,
          activeModule,
          PHASE4C_DEFAULTS.TRACE_LIMIT,
          reqId || undefined
        );
        setTraceLogs(logsRes);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : t.auditLoadFailed);
      } finally {
        setInspectLoading(false);
      }
    },
    [token, activeModule, t.auditLoadFailed]
  );

  async function handleCreateTech(payload: {
    email: string;
    full_name: string;
    password: string;
    ttl_days: number;
    notes: string;
  }) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await maintenanceApi.createTechnician(token, payload);
      setMsg(t.maintTechCreatedSuccess);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    } finally {
      setBusy(false);
    }
  }

  async function handleExtendTech(userId: string, ttlDays: number) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await maintenanceApi.updateTechnicianExpiry(token, userId, ttlDays);
      setMsg(t.maintTechExtendedSuccess);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    } finally {
      setBusy(false);
    }
  }

  async function handleRevokeTech(userId: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await maintenanceApi.revokeTechnician(token, userId);
      setMsg(t.maintTechRevokedSuccess);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateRequest(payload: {
    module_code: string;
    requested_duration_hours: number;
    reason: string;
  }) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await maintenanceApi.createRequest(token, payload);
      setMsg(t.maintReqSubmittedSuccess);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    } finally {
      setBusy(false);
    }
  }

  async function handleApproveRequest(requestId: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await maintenanceApi.approveRequest(token, requestId);
      setMsg(t.maintReqApprovedSuccess);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    } finally {
      setBusy(false);
    }
  }

  async function handleRejectRequest(requestId: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await maintenanceApi.rejectRequest(token, requestId);
      setMsg(t.maintReqRejectedSuccess);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    } finally {
      setBusy(false);
    }
  }

  async function handleRevokeRequest(requestId: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await maintenanceApi.revokeRequest(token, requestId);
      setMsg(t.maintReqRevokedSuccess);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack gap="lg" data-testid="maintenance-trace-view">
      <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
        <Group align="flex-start" gap="sm" wrap="nowrap">
          <ThemeIcon variant="light" color="teal" size="lg" radius="md">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </ThemeIcon>
          <div>
            <Title order={1} size="h2">
              {t.maintTitle}
            </Title>
            <Text size="xs" c="dimmed" mt={2}>
              {t.maintSubtitle}
            </Text>
          </div>
        </Group>
        <Button
          type="button"
          variant="default"
          size="xs"
          leftSection={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => void loadAll()}
        >
          {t.refresh}
        </Button>
      </Group>

      {isTempTech && (
        <Alert
          data-testid="tech-readonly-banner"
          color="yellow"
          variant="light"
          radius="md"
          icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
          title={t.maintReadOnlyBannerTitle}
        >
          <Group justify="space-between" align="center" gap="sm" wrap="wrap">
            <Text size="xs">{t.maintReadOnlyBannerDesc}</Text>
            {dashboard.actor.expires_at && (
              <Badge
                data-testid="tech-expiry-badge"
                variant="default"
                radius="sm"
                ff="monospace"
                size="sm"
              >
                {t.maintAccountExpiresLabel}:{" "}
                {formatLocalizedDateTime(dashboard.actor.expires_at, locale)}
              </Badge>
            )}
          </Group>
        </Alert>
      )}

      {msg && (
        <Alert color="teal" variant="light" radius="md">
          {msg}
        </Alert>
      )}
      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}

      {canManage && (
        <MaintenanceTechniciansPanel
          technicians={technicians}
          busy={busy}
          onCreate={handleCreateTech}
          onExtend={handleExtendTech}
          onRevoke={handleRevokeTech}
        />
      )}

      {(canManage || canTrace) && (
        <MaintenanceRequestsPanel
          requests={requests}
          canManage={canManage}
          canRequest={isTempTech || !canManage}
          busy={busy}
          activeModule={activeModule}
          onCreateRequest={handleCreateRequest}
          onApprove={handleApproveRequest}
          onReject={handleRejectRequest}
          onRevoke={handleRevokeRequest}
          onInspect={(mod) => void loadTraceForModule(mod)}
        />
      )}

      {(canManage || canTrace) && (
        <MaintenanceInspectorPanel
          activeModule={activeModule}
          inspectorTab={inspectorTab}
          loading={inspectLoading}
          traceData={traceData}
          traceLogs={traceLogs}
          requestIdFilter={traceRequestIdFilter}
          onRequestIdFilterChange={setTraceRequestIdFilter}
          onApplyRequestIdFilter={(id) => void loadTraceLogsForActiveModule(id)}
          onTabChange={setInspectorTab}
          onRefresh={() => {
            if (activeModule) void loadTraceForModule(activeModule);
          }}
        />
      )}
    </Stack>
  );
}
