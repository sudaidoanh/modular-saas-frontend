import { CheckCircle2 } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CustomerUnlockedLookup } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { formatCustomerDateTime, getCustomerBadgeStyle } from "./validators";

interface CustomerLookupsPanelProps {
  lookups: CustomerUnlockedLookup[];
}

export function CustomerLookupsPanel({ lookups }: CustomerLookupsPanelProps) {
  const { t } = useLocale();

  return (
    <section role="tabpanel" className="space-y-4">
      {lookups.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          No unlocked verification records for this email yet.
        </div>
      ) : (
        lookups.map((record) => (
          <article
            key={record.id}
            data-testid={`customer-lookup-${record.id}`}
            className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-stone-900">
                    {record.record_code}
                  </span>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[11px] text-stone-700">
                    {record.category}
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${getCustomerBadgeStyle(record.status_badge)}`}
                  >
                    {record.status_badge}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    {t.lookupUnlockedBadge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-stone-900">{record.subject_name}</h3>
                <p className="text-xs text-stone-600">{record.summary}</p>
              </div>

              <div className="text-right font-mono text-xs text-stone-500">
                <p className="font-semibold text-stone-900">{formatMoney(record.fee_cents)}</p>
                <p>{formatCustomerDateTime(record.unlocked_at || record.created_at)}</p>
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                Verified Record Details
              </p>
              <pre className="overflow-x-auto rounded-xl bg-stone-900 p-4 font-mono text-xs text-emerald-300">
                {JSON.stringify(record.details, null, 2)}
              </pre>
            </div>
          </article>
        ))
      )}
    </section>
  );
}
