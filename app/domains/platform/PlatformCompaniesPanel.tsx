import React, { useState } from "react";
import { Plus } from "lucide-react";
import { APP_ROUTES, INDUSTRY_OPTIONS, SUBDOMAINS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { DirectoryCompany, PlatformOverview } from "~/core/schemas";
import { companyPortalUrl, formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";

interface PlatformCompaniesPanelProps {
  overview: PlatformOverview;
  token: string;
  busy: boolean;
  slug: string;
  name: string;
  ownerEmail: string;
  industry: string;
  planCode: string;
  onSlugChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onOwnerEmailChange: (value: string) => void;
  onIndustryChange: (value: string) => void;
  onPlanCodeChange: (value: string) => void;
  onToggleCompanyStatus: (company: DirectoryCompany) => Promise<void>;
  onOnboardCompany: (e: React.FormEvent) => void;
}

export function PlatformCompaniesPanel({
  overview,
  token,
  busy,
  slug,
  name,
  ownerEmail,
  industry,
  planCode,
  onSlugChange,
  onNameChange,
  onOwnerEmailChange,
  onIndustryChange,
  onPlanCodeChange,
  onToggleCompanyStatus,
  onOnboardCompany,
}: PlatformCompaniesPanelProps) {
  const { t } = useLocale();
  const [suspendTarget, setSuspendTarget] = useState<DirectoryCompany | null>(null);

  async function confirmSuspend() {
    if (!suspendTarget) return;
    const target = suspendTarget;
    await onToggleCompanyStatus(target);
    setSuspendTarget(null);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-7">
        <h2 className="text-sm font-semibold text-stone-900">{t.hubDirectoryTitle}</h2>
        <div className="divide-y divide-stone-100">
          {overview.companies.map((c) => (
            <div
              key={c.id}
              data-testid={`platform-company-row-${c.id}`}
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
                  <span
                    data-testid={`company-version-${c.id}`}
                    className="ml-1 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600"
                  >
                    v{c.version_lock}
                  </span>
                </p>
                <p className="font-mono text-[11px] text-stone-500">
                  {c.slug}
                  {SUBDOMAINS.LOCALHOST_SUFFIX} · {c.schema_name} · {t.maxBranchesLabel}:{" "}
                  {c.max_branches}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  data-testid={`toggle-company-status-${c.id}`}
                  disabled={busy}
                  onClick={() => {
                    if (c.status === "active") {
                      setSuspendTarget(c);
                    } else {
                      void onToggleCompanyStatus(c);
                    }
                  }}
                  className={`whitespace-nowrap rounded border px-2.5 py-1 font-medium disabled:opacity-50 ${
                    c.status === "active"
                      ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  {c.status === "active" ? t.companySuspendBtn : t.companyReactivateBtn}
                </button>
                <a
                  href={companyPortalUrl(c.slug, APP_ROUTES.HOME, token)}
                  className="whitespace-nowrap rounded border border-stone-300 px-2.5 py-1 font-medium text-stone-700 hover:bg-stone-50"
                >
                  {t.platformPortalLink}
                </a>
                <a
                  href={companyPortalUrl(c.slug, APP_ROUTES.ADMIN, token)}
                  className="whitespace-nowrap rounded bg-stone-900 px-2.5 py-1 font-medium text-white"
                >
                  {t.platformAdminLink}
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-5">
        <h2 className="text-sm font-semibold text-stone-900">{t.platformOnboardTitle}</h2>
        <p className="text-xs text-stone-500">{t.platformOnboardDesc}</p>
        <form onSubmit={onOnboardCompany} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-stone-600">{t.slugLabel}</label>
            <input
              value={slug}
              onChange={(e) => onSlugChange(e.target.value.toLowerCase())}
              placeholder="acme-corp"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-stone-600">{t.companyNameLabel}</label>
            <input
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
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
              onChange={(e) => onOwnerEmailChange(e.target.value)}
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
                onChange={(e) => onIndustryChange(e.target.value)}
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
                onChange={(e) => onPlanCodeChange(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {overview.plans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name} ({formatMoney(p.monthly_price_cents)}
                    {t.perMonthSuffix})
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

      <ConfirmDangerModal
        open={suspendTarget !== null}
        variant="danger"
        title={t.dangerSuspendTitle}
        description={
          suspendTarget
            ? `${suspendTarget.name} (${suspendTarget.slug}) — ${t.dangerSuspendDesc}`
            : ""
        }
        confirmLabel={t.companySuspendBtn}
        loading={busy}
        onConfirm={confirmSuspend}
        onCancel={() => setSuspendTarget(null)}
      />
    </div>
  );
}
