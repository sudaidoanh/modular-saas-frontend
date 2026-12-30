import { AlertTriangle, CalendarCheck2 } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PlatformOverview } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

interface PlatformOverviewKpisProps {
  overview: PlatformOverview | null;
  busy: boolean;
  onMarkOverdue: () => void;
  onCloseMonthAll: () => void;
}

export function PlatformOverviewKpis({
  overview,
  busy,
  onMarkOverdue,
  onCloseMonthAll,
}: PlatformOverviewKpisProps) {
  const { t } = useLocale();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-2xl text-xs text-stone-600">{t.platformSubtitle}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onMarkOverdue}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            <AlertTriangle className="h-4 w-4" />
            {t.platformMarkOverdueBtn}
          </button>
          <button
            type="button"
            data-testid="platform-close-month-btn"
            disabled={busy}
            onClick={onCloseMonthAll}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            <CalendarCheck2 className="h-4 w-4" />
            {t.platformCloseAllBtn}
          </button>
        </div>
      </div>

      {overview && (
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
      )}
    </>
  );
}
