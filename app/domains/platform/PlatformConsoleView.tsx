import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Building2, CalendarCheck2, RefreshCw } from "lucide-react";
import {
  generateIdempotencyKey,
  isConflictError,
  platformApi,
  realtimeApi,
} from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, INDUSTRY_OPTIONS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import { useNotificationSocket } from "~/core/realtime/useNotificationSocket";
import type {
  DirectoryCompany,
  OutboxQueueMetrics,
  PlatformMigrationsStatus,
  PlatformOverview,
} from "~/core/schemas";
import { formatMoney, hubUrl } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { LiveToastStack } from "~/core/ui/LiveToastStack";
import { NotificationBell } from "~/core/ui/NotificationBell";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import { LoginView } from "~/domains/identity/LoginView";
import { PlatformCompaniesPanel } from "./PlatformCompaniesPanel";
import { PlatformOpsPanel } from "./PlatformOpsPanel";

export function PlatformConsoleView() {
  const { user, token, loading, logout } = useAuth();
  const { t } = useLocale();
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
      <header className="max-w-full overflow-x-clip border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-900 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-stone-900">{t.platformTitle}</h1>
              <p className="truncate font-mono text-xs text-stone-500">
                {SUBDOMAINS.PLATFORM}
                {SUBDOMAINS.LOCALHOST_SUFFIX}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <NotificationBell
              connected={notifSocket.connected}
              notifications={notifSocket.notifications}
              unreadCount={notifSocket.unreadCount}
              onMarkAllRead={notifSocket.markAllRead}
            />
            <LanguageSwitcher />
            <a
              href={hubUrl(APP_ROUTES.HOME)}
              className="shrink-0 whitespace-nowrap rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.platformHub}
            </a>
            <button
              type="button"
              onClick={load}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" /> {t.refresh}
            </button>
            <button
              type="button"
              onClick={logout}
              className="shrink-0 whitespace-nowrap rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-medium text-white"
            >
              {t.signOut}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-2xl text-xs text-stone-600">{t.platformSubtitle}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={runMarkOverdueInvoices}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              <AlertTriangle className="h-4 w-4" />
              {t.platformMarkOverdueBtn}
            </button>
            <button
              type="button"
              data-testid="platform-close-month-btn"
              disabled={busy}
              onClick={requestCloseMonthAll}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <CalendarCheck2 className="h-4 w-4" />
              {t.platformCloseAllBtn}
            </button>
          </div>
        </div>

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
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs text-stone-500">{t.platformActiveCompanies}</p>
                <p className="mt-1 text-2xl font-bold">{overview.companies.length}</p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs text-stone-500">{t.platformMrr}</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatMoney(overview.revenue.subscription_mrr_cents)}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs text-stone-500">{t.platformCommissionCollected}</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {formatMoney(overview.revenue.commission_collected_cents)}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs text-stone-500">{t.platformCommissionOutstanding}</p>
                <p className="mt-1 text-2xl font-bold text-amber-700">
                  {formatMoney(overview.revenue.commission_outstanding_cents)}
                </p>
              </div>
            </div>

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
