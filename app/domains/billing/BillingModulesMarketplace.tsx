import { AlertCircle, CheckCircle2, Database, Layers, RotateCcw, XCircle } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { ModuleCatalogEntry } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

interface BillingModulesMarketplaceProps {
  modules: ModuleCatalogEntry[];
  discountPct: number;
  enabledModules: Set<string>;
  busy: boolean;
  onSubscribe: (moduleCode: string) => void;
  onRequestCancel: (mod: ModuleCatalogEntry) => void;
  onRestore: (moduleCode: string) => void;
}

export function BillingModulesMarketplace({
  modules,
  discountPct,
  enabledModules,
  busy,
  onSubscribe,
  onRequestCancel,
  onRestore,
}: BillingModulesMarketplaceProps) {
  const { t } = useLocale();
  if (modules.length === 0) return null;

  const sorted = [...modules].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <section
      data-testid="billing-modules-marketplace"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <Layers className="h-4 w-4 text-teal-700" />
            {t.billingMarketplaceTitle}
          </h2>
          <p className="mt-1 text-xs text-stone-500">{t.billingMarketplaceSubtitle}</p>
        </div>
        {discountPct > 0 && (
          <span className="rounded-full bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800">
            -{discountPct}% {t.billingModuleDiscountBadge}
          </span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sorted.map((mod) => {
          const missingDeps = mod.depends_on.filter((dep) => !enabledModules.has(dep));
          const hasMissingDep = missingDeps.length > 0;
          const isDiscounted =
            !mod.is_default_free &&
            discountPct > 0 &&
            mod.base_monthly_price_cents > mod.effective_price_cents;

          let statusPill: { label: string; className: string };
          if (mod.status === "active") {
            statusPill = {
              label: t.moduleStatusActive,
              className: "bg-emerald-100 text-emerald-900",
            };
          } else if (mod.status === "pending_deletion") {
            statusPill = {
              label: `${t.moduleStatusPendingDeletion} · ${mod.days_remaining ?? 0}${t.daysLeftShort}`,
              className: "bg-red-100 text-red-800",
            };
          } else if (mod.status === "purged") {
            statusPill = {
              label: t.moduleStatusPurged,
              className: "bg-stone-200 text-stone-700",
            };
          } else {
            statusPill = {
              label: t.moduleStatusNotSubscribed,
              className: "bg-amber-100 text-amber-900",
            };
          }

          return (
            <div
              key={mod.code}
              data-testid={`module-card-${mod.code}`}
              className={`flex flex-col justify-between rounded-xl border p-4 text-xs ${
                mod.status === "pending_deletion"
                  ? "border-red-200 bg-red-50/30"
                  : mod.status === "active"
                    ? "border-emerald-200 bg-emerald-50/20"
                    : "border-stone-200 bg-stone-50/70"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-stone-900">{mod.name}</p>
                    <p className="font-mono text-[10px] uppercase text-stone-500">{mod.code}</p>
                  </div>
                  <span
                    data-testid={`module-status-${mod.code}`}
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${statusPill.className}`}
                  >
                    {statusPill.label}
                  </span>
                </div>

                <p className="leading-relaxed text-stone-600">{mod.description}</p>

                <div className="flex flex-wrap items-baseline gap-2">
                  {mod.is_default_free ? (
                    <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-800">
                      {t.moduleFreeBadge}
                    </span>
                  ) : (
                    <>
                      {isDiscounted && (
                        <span
                          data-testid={`module-base-price-${mod.code}`}
                          className="font-mono text-xs text-stone-400 line-through"
                        >
                          {formatMoney(mod.base_monthly_price_cents)}
                        </span>
                      )}
                      <span
                        data-testid={`module-effective-price-${mod.code}`}
                        className="font-mono text-base font-bold text-stone-900"
                      >
                        {formatMoney(mod.effective_price_cents)}
                        <span className="text-[11px] font-normal text-stone-500">
                          {t.perMonthSuffix}
                        </span>
                      </span>
                      {isDiscounted && (
                        <span className="rounded bg-teal-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-900">
                          -{discountPct}%
                        </span>
                      )}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {mod.depends_on.length > 0 && (
                    <span
                      data-testid={`module-depends-${mod.code}`}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] ${
                        hasMissingDep
                          ? "bg-amber-100 font-semibold text-amber-900"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      {t.moduleRequiresLabel}: {mod.depends_on.join(", ")}
                    </span>
                  )}
                  {mod.migrated_at && (
                    <span className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-0.5 font-mono text-[10px] text-teal-800">
                      <Database className="h-3 w-3 shrink-0" />
                      {t.moduleDbOwnerMigrated}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 border-t border-stone-200/70 pt-3">
                {mod.status === "not_subscribed" || mod.status === "purged" ? (
                  <button
                    type="button"
                    data-testid={`subscribe-module-${mod.code}`}
                    disabled={busy || hasMissingDep}
                    title={
                      hasMissingDep
                        ? `${t.moduleRequiresLabel}: ${missingDeps.join(", ")}`
                        : undefined
                    }
                    onClick={() => onSubscribe(mod.code)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t.moduleSubscribeBtn}
                  </button>
                ) : mod.status === "pending_deletion" ? (
                  <button
                    type="button"
                    data-testid={`restore-module-${mod.code}`}
                    disabled={busy || hasMissingDep}
                    title={
                      hasMissingDep
                        ? `${t.moduleRequiresLabel}: ${missingDeps.join(", ")}`
                        : undefined
                    }
                    onClick={() => onRestore(mod.code)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t.moduleRestoreBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid={`cancel-module-${mod.code}`}
                    disabled={busy}
                    onClick={() => onRequestCancel(mod)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {t.moduleCancelBtn}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
