import { AlertTriangle, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CompanyBilling } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

interface BillingPlansSectionProps {
  billing: CompanyBilling;
  busy: boolean;
  onSwitchPlan: (planCode: string) => void;
  onRequestCancelPlan: () => void;
  onRestorePlan: () => void;
}

export function BillingPlansSection({
  billing,
  busy,
  onSwitchPlan,
  onRequestCancelPlan,
  onRestorePlan,
}: BillingPlansSectionProps) {
  const { t } = useLocale();
  const isPlanPendingDeletion = billing.plan_status === "pending_deletion";

  return (
    <section
      data-testid="billing-plans-section"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <Sparkles className="h-4 w-4 text-teal-700" />
            {t.hubPlansTitle}
          </h2>
          <p className="mt-1 text-xs text-stone-500">{t.billingPlansNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPlanPendingDeletion ? (
            <>
              <span
                data-testid="plan-pending-deletion-badge"
                className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-red-800"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {t.billingPlanPendingDeletionBadge} · {billing.plan_days_remaining ?? 0}
                {t.daysLeftShort}
              </span>
              <button
                type="button"
                data-testid="restore-plan-btn"
                disabled={busy}
                onClick={onRestorePlan}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.billingRestorePlanBtn}
              </button>
            </>
          ) : (
            <button
              type="button"
              data-testid="cancel-plan-btn"
              disabled={busy}
              onClick={onRequestCancelPlan}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              {t.billingCancelPlanBtn}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {billing.available_plans.map((p) => {
          const isCurrent = p.code === billing.plan_code;
          const freeModules = p.default_modules.length > 0 ? p.default_modules : p.included_modules;
          return (
            <div
              key={p.code}
              data-testid={`plan-card-${p.code}`}
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                isCurrent ? "border-teal-600 bg-teal-50/40" : "border-stone-200 bg-stone-50"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold uppercase text-stone-900">
                    {p.name}
                  </span>
                  <span className="text-base font-bold text-stone-900">
                    {formatMoney(p.monthly_price_cents)}
                    {t.perMonthSuffix}
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-600">{p.description}</p>

                <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[11px]">
                  <span className="rounded bg-white px-2 py-0.5 text-stone-700">
                    {t.maxBranchesLabel}: <strong>{p.max_branches}</strong>
                  </span>
                  <span
                    data-testid={`plan-discount-${p.code}`}
                    className={`rounded px-2 py-0.5 font-semibold ${
                      p.module_discount_pct > 0
                        ? "bg-teal-100 text-teal-900"
                        : "bg-stone-200/70 text-stone-600"
                    }`}
                  >
                    {p.module_discount_pct}% {t.billingModuleDiscountBadge}
                  </span>
                </div>

                {freeModules.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1">
                    <span className="text-[10px] font-medium uppercase text-stone-500">
                      {t.billingDefaultIncludedLabel}:
                    </span>
                    {freeModules.map((m) => (
                      <span
                        key={m}
                        className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-700"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={busy || isCurrent}
                onClick={() => onSwitchPlan(p.code)}
                className="mt-4 w-full rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
              >
                {isCurrent ? t.billingCurrentPlanBtn : t.billingUpgradeBtn}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
