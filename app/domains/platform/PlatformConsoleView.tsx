import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  generateIdempotencyKey,
  isConflictError,
  platformApi,
  realtimeApi,
} from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, INDUSTRY_OPTIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import { useNotificationSocket } from "~/core/realtime/useNotificationSocket";
import type {
  DirectoryCompany,
  OutboxQueueMetrics,
  PlatformMigrationsStatus,
  PlatformOverview,
} from "~/core/schemas";
import { hubUrl } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { LiveToastStack } from "~/core/ui/LiveToastStack";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import { LoginView } from "~/domains/identity/LoginView";
import { PlatformCompaniesPanel } from "./PlatformCompaniesPanel";
import { PlatformConsoleHeader, type PlatformConsoleTab } from "./PlatformConsoleHeader";
import { PlatformKanbanPanel } from "./PlatformKanbanPanel";
import { PlatformMessagesPanel } from "./PlatformMessagesPanel";
import { PlatformOpsPanel } from "./PlatformOpsPanel";
import { PlatformOverviewKpis } from "./PlatformOverviewKpis";

export function PlatformConsoleView() {
  const { user, token, loading, logout } = useAuth();
  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState<PlatformConsoleTab>("overview");
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const [migrations, setMigrations] = useState<PlatformMigrationsStatus | null>(null);
  const [outboxQueues, setOutboxQueues] = useState<OutboxQueueMetrics | null>(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const [closeMonthConfirmOpen, setCloseMonthConfirmOpen] = useState(false);
  const pendingCloseMonthKeyRef = useRef<string | null>(null);

  const isPlatformOperator = Boolean(
    user?.is_platform_admin && (!user.realm || user.realm === "platform")
  );

  const notifSocket = useNotificationSocket({
    realm: "platform",
    token,
    enabled: Boolean(token && isPlatformOperator),
  });

  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [industry, setIndustry] = useState<string>(INDUSTRY_OPTIONS[0].value);
  const [planCode, setPlanCode] = useState("growth");
  const [onboardIdempotencyKey, setOnboardIdempotencyKey] = useState(() =>
    generateIdempotencyKey("company-provision")
  );

  const resetOnboardKey = () => {
    setOnboardIdempotencyKey(generateIdempotencyKey("company-provision"));
  };

  const load = useCallback(async () => {
    if (!token) return;
    setError("");
    setStaleConflict(false);
    try {
      const [ov, mig, queues] = await Promise.all([
        platformApi.overview(token),
        platformApi.migrationsStatus(token),
        realtimeApi.platformOutboxQueues(token).catch(() => null),
      ]);
      setOverview(ov);
      setMigrations(mig);
      setOutboxQueues(queues);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load platform overview");
    }
  }, [token]);

  useEffect(() => {
    if (token && isPlatformOperator) {
      load();
    }
  }, [token, isPlatformOperator, load]);

  if (loading) return <div className="p-8 text-sm text-stone-500">Loading...</div>;
  if (!token || !user) return <LoginView redirectTo={APP_ROUTES.HOME} />;

  if (!isPlatformOperator) {
    return (
      <div className="mx-auto max-w-lg p-10">
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          <p className="font-semibold">Platform Admin role required (`platform@nexus.dev`).</p>
          <div className="flex gap-2">
            <button
              onClick={logout}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white"
            >
              {t.signOut}
            </button>
            <a
              href={hubUrl(APP_ROUTES.HOME)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium"
            >
              {t.platformHub}
            </a>
          </div>
        </div>
      </div>
    );
  }

  async function onboardCompany(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    setStaleConflict(false);
    try {
      await platformApi.provisionCompany(
        token,
        {
          slug,
          name,
          industry,
          owner_email: ownerEmail,
          plan_code: planCode,
        },
        onboardIdempotencyKey
      );
      setOnboardIdempotencyKey(generateIdempotencyKey("company-provision"));
      setSlug("");
      setName("");
      setOwnerEmail("");
      setMsg(`Provisioned company schema company_${slug.replace(/-/g, "_")} successfully.`);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Provisioning failed");
    } finally {
      setBusy(false);
    }
  }

  function requestCloseMonthAll() {
    setError("");
    setMsg("");
    setStaleConflict(false);
    if (!pendingCloseMonthKeyRef.current) {
      pendingCloseMonthKeyRef.current = generateIdempotencyKey("platform-close-month");
    }
    setCloseMonthConfirmOpen(true);
  }

  async function confirmCloseMonthAll() {
    if (!token) return;
    if (!pendingCloseMonthKeyRef.current) {
      pendingCloseMonthKeyRef.current = generateIdempotencyKey("platform-close-month");
    }
    const idempotencyKey = pendingCloseMonthKeyRef.current;

    setBusy(true);
    setError("");
    setMsg("");
    try {
      const res = await platformApi.closeMonthAll(token, undefined, idempotencyKey);
      pendingCloseMonthKeyRef.current = null;
      setMsg(`1st-of-month close complete: issued/updated ${res.issued_count} company invoices.`);
      setCloseMonthConfirmOpen(false);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Monthly close failed");
      setCloseMonthConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  }

  async function runMarkOverdueInvoices() {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const res = await platformApi.markOverdueInvoices(token);
      setMsg(`Overdue check complete: marked ${res.overdue_count} invoice(s) overdue.`);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Overdue invoice check failed");
    } finally {
      setBusy(false);
    }
  }

  async function runPendingMigrations() {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const res = await platformApi.runMigrations(token);
      const appliedCount =
        typeof res?.applied_count === "number"
          ? ` (${res.applied_count} ${t.migrationsAppliedLabel})`
          : "";
      setMsg(`${t.platformMigrationsTitle} — ${t.migrationsUpToDate}${appliedCount}`);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to run migrations");
    } finally {
      setBusy(false);
    }
  }

  async function toggleCompanyStatus(company: DirectoryCompany) {
    if (!token) return;
    const nextStatus = company.status === "active" ? "suspended" : "active";
    setBusy(true);
    setError("");
    setMsg("");
    setStaleConflict(false);
    try {
      await platformApi.updateCompanyStatus(token, company.id, nextStatus, company.version_lock);
      setMsg(`${company.name}: ${nextStatus === "active" ? t.statusActive : t.statusSuspended}`);
      await load();
    } catch (err: unknown) {
      if (isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to update company status");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-stone-50 text-stone-900">
      <PlatformConsoleHeader
        activeTab={activeTab}
        connected={notifSocket.connected}
        notifications={notifSocket.notifications}
        unreadCount={notifSocket.unreadCount}
        onMarkAllRead={notifSocket.markAllRead}
        onTabChange={setActiveTab}
        onRefresh={load}
        onLogout={logout}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === "kanban" ? (
          <PlatformKanbanPanel
            token={token}
            lastNotification={notifSocket.notifications[0] ?? null}
          />
        ) : activeTab === "chat" ? (
          <PlatformMessagesPanel
            token={token}
            currentUserEmail={user.email}
            lastNotification={notifSocket.notifications[0] ?? null}
          />
        ) : (
          <>
            <PlatformOverviewKpis
              overview={overview}
              busy={busy}
              onMarkOverdue={runMarkOverdueInvoices}
              onCloseMonthAll={requestCloseMonthAll}
            />

            {staleConflict && <StaleVersionBanner onReload={load} reloading={busy} />}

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

            {overview && (
              <>
                <PlatformCompaniesPanel
                  overview={overview}
                  busy={busy}
                  slug={slug}
                  name={name}
                  ownerEmail={ownerEmail}
                  industry={industry}
                  planCode={planCode}
                  onSlugChange={(v) => {
                    setSlug(v);
                    resetOnboardKey();
                  }}
                  onNameChange={(v) => {
                    setName(v);
                    resetOnboardKey();
                  }}
                  onOwnerEmailChange={(v) => {
                    setOwnerEmail(v);
                    resetOnboardKey();
                  }}
                  onIndustryChange={(v) => {
                    setIndustry(v);
                    resetOnboardKey();
                  }}
                  onPlanCodeChange={(v) => {
                    setPlanCode(v);
                    resetOnboardKey();
                  }}
                  onToggleCompanyStatus={toggleCompanyStatus}
                  onOnboardCompany={onboardCompany}
                />

                <PlatformOpsPanel
                  overview={overview}
                  migrations={migrations}
                  outboxQueues={outboxQueues}
                  busy={busy}
                  onRunPendingMigrations={runPendingMigrations}
                />
              </>
            )}
          </>
        )}
      </main>

      <LiveToastStack toasts={notifSocket.toasts} onDismiss={notifSocket.dismissToast} />

      <ConfirmDangerModal
        open={closeMonthConfirmOpen}
        variant="warning"
        title={t.dangerCloseMonthTitle}
        description={t.dangerCloseMonthDesc}
        confirmLabel={t.platformCloseAllBtn}
        loading={busy}
        onConfirm={confirmCloseMonthAll}
        onCancel={() => setCloseMonthConfirmOpen(false)}
      />
    </div>
  );
}
