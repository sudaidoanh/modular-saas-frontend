import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarCheck2,
  Database,
  Play,
  Plus,
  RefreshCw,
} from "lucide-react";
import { platformApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, INDUSTRY_OPTIONS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PlatformMigrationsStatus, PlatformOverview } from "~/core/schemas";
import { companyPortalUrl, formatMoney, hubUrl } from "~/core/tenant/tenantHost";
import { LoginView } from "~/domains/identity/LoginView";

export function PlatformConsoleView() {
  const { user, token, loading, logout } = useAuth();
  const { t } = useLocale();
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const [migrations, setMigrations] = useState<PlatformMigrationsStatus | null>(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [industry, setIndustry] = useState<string>(INDUSTRY_OPTIONS[0].value);
  const [planCode, setPlanCode] = useState("growth");

  const load = useCallback(async () => {
    if (!token) return;
    setError("");
    try {
      const [ov, mig] = await Promise.all([
        platformApi.overview(token),
        platformApi.migrationsStatus(token),
      ]);
      setOverview(ov);
      setMigrations(mig);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load platform overview");
    }
  }, [token]);

  useEffect(() => {
    if (token && user?.is_platform_admin) {
      load();
    }
  }, [token, user, load]);

  if (loading) return <div className="p-8 text-sm text-stone-500">Loading...</div>;
  if (!token || !user) return <LoginView redirectTo={APP_ROUTES.HOME} />;

  if (!user.is_platform_admin) {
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
              href={hubUrl(APP_ROUTES.HOME, token)}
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
    try {
      await platformApi.provisionCompany(token, {
        slug,
        name,
        industry,
        owner_email: ownerEmail,
        plan_code: planCode,
      });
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

  async function runMonthlyCloseAll() {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const res = await platformApi.closeMonthAll(token);
      setMsg(`1st-of-month close complete: issued/updated ${res.issued_count} company invoices.`);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Monthly close failed");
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

  async function toggleCompanyStatus(
    companyId: string,
    companyName: string,
    currentStatus: string
  ) {
    if (!token) return;
    const nextStatus = currentStatus === "active" ? "suspended" : "active";
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await platformApi.updateCompanyStatus(token, companyId, nextStatus);
      setMsg(`${companyName}: ${nextStatus === "active" ? t.statusActive : t.statusSuspended}`);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update company status");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-900 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-stone-900">{t.platformTitle}</h1>
              <p className="font-mono text-xs text-stone-500">platform.localhost</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <a
              href={hubUrl(APP_ROUTES.HOME, token)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.platformHub}
            </a>
            <button
              onClick={load}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> {t.refresh}
            </button>
            <button
              onClick={logout}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white"
            >
              {t.signOut}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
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
              disabled={busy}
              onClick={runMonthlyCloseAll}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <CalendarCheck2 className="h-4 w-4" />
              {t.platformCloseAllBtn}
            </button>
          </div>
        </div>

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

            <div className="grid gap-6 lg:grid-cols-12">
              <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-7">
                <h2 className="text-sm font-semibold text-stone-900">{t.hubDirectoryTitle}</h2>
                <div className="divide-y divide-stone-100">
                  {overview.companies.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-stone-900">
                          {c.name}{" "}
                          <span className="ml-1 rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] uppercase text-teal-800">
                            {c.plan_code}
                          </span>
                          <span
                            className={`ml-1 rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                              c.status === "active"
                                ? "bg-emerald-50 text-emerald-800"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {c.status === "active" ? t.statusActive : t.statusSuspended}
                          </span>
                        </p>
                        <p className="font-mono text-[11px] text-stone-500">
                          {c.slug}.localhost · {c.schema_name} · max {c.max_branches} branches
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => toggleCompanyStatus(c.id, c.name, c.status)}
                          className={`rounded border px-2.5 py-1 font-medium disabled:opacity-50 ${
                            c.status === "active"
                              ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                              : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          }`}
                        >
                          {c.status === "active" ? t.companySuspendBtn : t.companyReactivateBtn}
                        </button>
                        <a
                          href={companyPortalUrl(c.slug, APP_ROUTES.HOME, token)}
                          className="rounded border border-stone-300 px-2.5 py-1 font-medium text-stone-700 hover:bg-stone-50"
                        >
                          Portal
                        </a>
                        <a
                          href={companyPortalUrl(c.slug, APP_ROUTES.ADMIN, token)}
                          className="rounded bg-stone-900 px-2.5 py-1 font-medium text-white"
                        >
                          Admin
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-5">
                <h2 className="text-sm font-semibold text-stone-900">{t.platformOnboardTitle}</h2>
                <p className="text-xs text-stone-500">{t.platformOnboardDesc}</p>
                <form onSubmit={onboardCompany} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs text-stone-600">{t.slugLabel}</label>
                    <input
                      value={slug}
                      onChange={(e) => setSlug(e.target.value.toLowerCase())}
                      placeholder="acme-corp"
                      required
                      className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-stone-600">
                      {t.companyNameLabel}
                    </label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Acme Retail Group"
                      required
                      className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-stone-600">{t.ownerEmailLabel}</label>
                    <input
                      type="email"
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      placeholder="owner@acme.dev"
                      required
                      className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs text-stone-600">{t.industryLabel}</label>
                      <select
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        {INDUSTRY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {t[opt.labelKey]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-stone-600">{t.planLabel}</label>
                      <select
                        value={planCode}
                        onChange={(e) => setPlanCode(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        {overview.plans.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.name} ({formatMoney(p.monthly_price_cents)}/mo)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {busy ? t.platformOnboarding : t.platformOnboardBtn}
                  </button>
                </form>
              </section>
            </div>

            <section className="rounded-xl border border-stone-200 bg-white p-5">
              <h2 className="mb-3 text-sm font-semibold text-stone-900">
                {t.platformInvoicesTitle}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 text-stone-500">
                    <tr>
                      <th className="py-2 pr-4">Invoice</th>
                      <th className="py-2 pr-4">Company</th>
                      <th className="py-2 pr-4">Month / Due</th>
                      <th className="py-2 pr-4">Net Sales</th>
                      <th className="py-2 pr-4">1% Due</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {overview.revenue.invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2.5 pr-4 font-mono font-semibold">
                          {inv.invoice_number}
                        </td>
                        <td className="py-2.5 pr-4">{inv.company_name || inv.company_slug}</td>
                        <td className="py-2.5 pr-4 font-mono">
                          {inv.billing_month} (due {inv.due_date})
                        </td>
                        <td className="py-2.5 pr-4">{formatMoney(inv.net_sales_cents)}</td>
                        <td className="py-2.5 pr-4 font-semibold text-teal-800">
                          {formatMoney(inv.commission_due_cents)}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                              inv.status === "paid"
                                ? "bg-emerald-50 text-emerald-800"
                                : inv.status === "overdue"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {migrations && (
              <section
                data-testid="platform-migrations-card"
                className="space-y-4 rounded-xl border border-stone-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                      <Database className="h-4 w-4 text-teal-700" />
                      {t.platformMigrationsTitle}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-stone-600">
                      <span className="rounded bg-stone-100 px-2 py-0.5">
                        {t.migrationsControlLabel}:{" "}
                        <strong className="text-stone-900">
                          {migrations.latest_control_version}
                        </strong>{" "}
                        ({migrations.total_control_migrations})
                      </span>
                      <span className="rounded bg-teal-50 px-2 py-0.5 text-teal-900">
                        {t.migrationsCompanySchemasLabel}:{" "}
                        <strong>{migrations.latest_company_version}</strong> (
                        {migrations.total_company_migrations})
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="platform-run-migrations-btn"
                    disabled={busy}
                    onClick={runPendingMigrations}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {t.platformRunMigrationsBtn}
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-stone-200 text-stone-500">
                      <tr>
                        <th className="py-2 pr-4">{t.migrationsColSchema}</th>
                        <th className="py-2 pr-4">{t.migrationsColApplied}</th>
                        <th className="py-2 pr-4">{t.migrationsColLatestVersion}</th>
                        <th className="py-2 pr-4">{t.migrationsColStatus}</th>
                        <th className="py-2">{t.migrationsColLastApplied}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {migrations.schemas.map((s) => (
                        <tr key={s.target_schema}>
                          <td className="py-2.5 pr-4">
                            <span className="font-mono font-semibold text-stone-900">
                              {s.target_schema}
                            </span>
                            {s.company_slug && (
                              <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                                {s.company_slug}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 font-mono">
                            {s.applied_count} / {s.expected_count}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-stone-700">
                            {s.latest_version ?? "—"}
                          </td>
                          <td className="py-2.5 pr-4">
                            <span
                              data-testid={`migration-status-${s.target_schema}`}
                              className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                                s.up_to_date
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {s.up_to_date ? t.migrationsUpToDate : t.migrationsPending}
                            </span>
                          </td>
                          <td className="py-2.5 font-mono text-[11px] text-stone-500">
                            {s.last_applied_at
                              ? s.last_applied_at.replace("T", " ").slice(0, 19)
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
