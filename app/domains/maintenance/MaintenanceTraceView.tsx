import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { RefreshCw, ShieldAlert, Wrench } from "lucide-react";
import { maintenanceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PHASE4C_PERMISSIONS, PHASE4C_ROLES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  MaintenanceAccessRequest,
  MaintenanceTechnician,
  TraceDataResponse,
  TraceLogsResponse,
} from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { MaintenanceInspectorPanel } from "./MaintenanceInspectorPanel";
import { MaintenanceRequestsPanel } from "./MaintenanceRequestsPanel";
import { MaintenanceTechniciansPanel } from "./MaintenanceTechniciansPanel";

export function MaintenanceTraceView() {
  const { dashboard, lastNotification } = useOutletContext<AdminOutletContext>();
  const { token } = useAuth();
  const { t } = useLocale();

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
      setError(err instanceof Error ? err.message : "Failed to load maintenance data");
    }
  }, [token, canManage, canTrace]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (lastNotification?.event_type?.startsWith("maintenance.")) {
      void loadAll();
    }
  }, [lastNotification, loadAll]);

  const loadTraceForModule = useCallback(
    async (moduleCode: string) => {
      if (!token) return;
      setActiveModule(moduleCode);
      setInspectLoading(true);
      setError("");
      try {
        const [dataRes, logsRes] = await Promise.all([
          maintenanceApi.traceData(token, moduleCode),
          maintenanceApi.traceLogs(token, moduleCode),
        ]);
        setTraceData(dataRes);
        setTraceLogs(logsRes);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to inspect module");
      } finally {
        setInspectLoading(false);
      }
    },
    [token]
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
      setError(err instanceof Error ? err.message : "Failed to create technician");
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
      setError(err instanceof Error ? err.message : "Failed to extend expiry");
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
      setError(err instanceof Error ? err.message : "Failed to revoke technician");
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
      setError(err instanceof Error ? err.message : "Failed to submit access request");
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
      setError(err instanceof Error ? err.message : "Failed to approve request");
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
      setError(err instanceof Error ? err.message : "Failed to reject request");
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
      setError(err instanceof Error ? err.message : "Failed to revoke grant");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" data-testid="maintenance-trace-view">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-stone-900">{t.maintTitle}</h1>
            <p className="mt-0.5 text-xs text-stone-600">{t.maintSubtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t.refresh}
        </button>
      </div>

      {isTempTech && (
        <div
          data-testid="tech-readonly-banner"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-bold">{t.maintReadOnlyBannerTitle}</p>
              <p className="mt-0.5 text-xs text-amber-900">{t.maintReadOnlyBannerDesc}</p>
            </div>
          </div>
          {dashboard.actor.expires_at && (
            <span
              data-testid="tech-expiry-badge"
              className="rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-xs font-semibold text-amber-950"
            >
              {t.maintAccountExpiresLabel}: {new Date(dashboard.actor.expires_at).toLocaleString()}
            </span>
          )}
        </div>
      )}

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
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
          onTabChange={setInspectorTab}
          onRefresh={() => {
            if (activeModule) void loadTraceForModule(activeModule);
          }}
        />
      )}
    </div>
  );
}
