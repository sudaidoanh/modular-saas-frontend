import { useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Cloud,
  Database,
  ExternalLink,
  Layers,
  Lock,
  Mail,
  PackageCheck,
} from "lucide-react";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, DEMO_PASSWORD, SEO_DEFAULTS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { DirectoryResponse } from "~/core/schemas";
import { companyPortalUrl, formatMoney, platformUrl } from "~/core/tenant/tenantHost";
import { DemoRoleButtons } from "~/domains/identity/DemoRoleButtons";

export function PortalHubView({
  initialDirectory,
}: {
  initialDirectory: DirectoryResponse | null;
}) {
  const { user, token, login, logout } = useAuth();
  const { t } = useLocale();
  const [error, setError] = useState("");
  const [busyEmail, setBusyEmail] = useState("");

  async function quickLogin(email: string) {
    setBusyEmail(email);
    setError("");
    try {
      await login(email, DEMO_PASSWORD);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setBusyEmail("");
    }
  }

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-stone-50 text-stone-900">
      <header className="max-w-full overflow-x-clip border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-900 font-mono text-sm font-semibold text-white">
              MS
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight text-stone-900">
                {t.appName}
              </h1>
              <p className="truncate text-xs text-stone-500">{t.appSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
            <LanguageSwitcher />
            {initialDirectory && (
              <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-stone-200 bg-stone-100 px-3 py-1 font-mono text-xs text-stone-700">
                <Cloud className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                cloud={initialDirectory.cloud_provider}
              </span>
            )}
            {user ? (
              <div className="flex items-center gap-2">
                <span className="max-w-[140px] truncate rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-900">
                  {user.full_name}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="shrink-0 whitespace-nowrap rounded-md border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  {t.signOut}
                </button>
              </div>
            ) : (
              <span className="whitespace-nowrap text-xs text-stone-500">{t.notSignedIn}</span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-stone-900 px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-stone-100">
              {t.hubBadge}
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-stone-900">{t.hubTitle}</h2>
            <p className="max-w-2xl text-sm leading-relaxed text-stone-600">{t.hubDescription}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={platformUrl(APP_ROUTES.HOME, user?.is_platform_admin ? token : null)}
                className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-stone-800"
              >
                <Building2 className="h-4 w-4" />
                {t.platformConsole}
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <a
                href={initialDirectory?.mailpit_ui_url || SEO_DEFAULTS.DEFAULT_MAILPIT_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 transition hover:bg-stone-50"
              >
                <Mail className="h-4 w-4 text-teal-700" />
                {t.mailpitInbox}
                <ExternalLink className="h-3.5 w-3.5 text-stone-400" />
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-5">
            <h3 className="mb-2 text-sm font-semibold text-stone-900">{t.hubAuthTitle}</h3>
            <p className="mb-4 text-xs text-stone-500">{t.hubAuthSubtitle}</p>
            <DemoRoleButtons onSelect={quickLogin} hostMode={{ kind: "hub" }} />
            {busyEmail && (
              <p className="mt-2 text-xs text-teal-700">
                {t.signingInPrefix} {busyEmail}...
              </p>
            )}
          </div>
        </section>

        {(initialDirectory?.plans?.length || 0) > 0 && (
          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-stone-900">{t.hubPlansTitle}</h3>
            <div className="grid gap-4 md:grid-cols-3">
              {initialDirectory!.plans.map((plan) => (
                <div
                  key={plan.code}
                  className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase text-teal-800">
                      {plan.name}
                    </span>
                    <span className="text-lg font-bold text-stone-900">
                      {formatMoney(plan.monthly_price_cents)}
                      {t.perMonthSuffix}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-stone-600">{plan.description}</p>
                  <p className="mt-2 font-mono text-[11px] text-stone-500">
                    {t.maxBranchesLabel}: {plan.max_branches} · +{plan.commission_rate_bps / 100}%
                    GMV
                  </p>
                  {plan.module_discount_pct > 0 && (
                    <span className="mt-2 inline-block rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-teal-800">
                      {plan.module_discount_pct}% {t.billingModuleDiscountBadge}
                    </span>
                  )}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(plan.default_modules.length > 0
                      ? plan.default_modules
                      : plan.included_modules
                    ).map((m) => (
                      <span
                        key={m}
                        className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] text-stone-700"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <h3 className="text-lg font-semibold text-stone-900">{t.hubDirectoryTitle}</h3>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(initialDirectory?.companies || []).map((company) => (
              <div
                key={company.id}
                className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-xs transition hover:border-stone-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-block rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] uppercase text-stone-600">
                          {company.industry}
                        </span>
                        <span className="inline-block rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] uppercase text-teal-800">
                          {company.plan_code}
                        </span>
                      </div>
                      <h4 className="mt-2 text-base font-semibold text-stone-900">
                        {company.name}
                      </h4>
                    </div>
                    <PackageCheck className="h-5 w-5 text-stone-400" />
                  </div>
                  <div className="mt-3 space-y-1.5 font-mono text-xs text-stone-600">
                    <div className="flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span className="truncate">
                        {company.slug}
                        {SUBDOMAINS.LOCALHOST_SUFFIX}
                        {SUBDOMAINS.DEFAULT_PORT}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Database className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                      <span className="truncate">schema: {company.schema_name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                      <span>
                        FORCE RLS · {t.maxBranchesLabel}: {company.max_branches}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {company.enabled_modules.map((m) => (
                      <span
                        key={m}
                        className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-mono text-[10px] text-stone-700"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-stone-100 pt-4">
                  <a
                    href={companyPortalUrl(
                      company.slug,
                      APP_ROUTES.HOME,
                      !user?.is_platform_admin && user?.memberships?.[company.slug] ? token : null
                    )}
                    className="flex-1 rounded-lg bg-stone-900 px-3 py-2 text-center text-xs font-medium text-white hover:bg-stone-800"
                  >
                    {t.visitPortal}
                  </a>
                  <a
                    href={companyPortalUrl(
                      company.slug,
                      APP_ROUTES.ADMIN,
                      !user?.is_platform_admin && user?.memberships?.[company.slug] ? token : null
                    )}
                    className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-center text-xs font-medium text-stone-800 hover:bg-stone-50"
                  >
                    {t.adminPanel}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
