import { AlertTriangle, MailCheck, RotateCcw } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { RetentionNotice } from "~/core/schemas";

interface BillingRetentionAlertsProps {
  notices: RetentionNotice[];
  busy: boolean;
  onRestorePlan: () => void;
  onRestoreModule: (moduleCode: string) => void;
}

export function BillingRetentionAlerts({
  notices,
  busy,
  onRestorePlan,
  onRestoreModule,
}: BillingRetentionAlertsProps) {
  const { t } = useLocale();
  if (notices.length === 0) return null;

  return (
    <section
      data-testid="billing-retention-alerts"
      className="space-y-3 rounded-xl border border-red-200 bg-red-50/50 p-5"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-red-600" />
        <h2 className="text-sm font-semibold text-red-900">{t.retentionAlertsHeading}</h2>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {notices.map((notice) => (
          <div
            key={`${notice.scope}-${notice.target_code}`}
            data-testid={`retention-card-${notice.scope}-${notice.target_code}`}
            className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-white p-4 text-xs"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-red-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-red-800">
                    {notice.scope === "plan" ? t.retentionScopePlan : t.retentionScopeModule}
                  </span>
                  <span className="font-semibold text-stone-900">{notice.target_name}</span>
                </div>
                <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-red-800">
                  {notice.days_remaining}
                  {t.daysLeftShort}
                </span>
              </div>
              <p className="text-stone-600">
                <strong>{notice.days_remaining}</strong> {t.retentionDaysRemainingLabel}
              </p>
              <p className="font-mono text-[11px] text-stone-500">
                {t.retentionPurgeAfterLabel}: {notice.purge_after.slice(0, 10)}
              </p>
              {notice.warning_email_sent && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-900">
                  <MailCheck className="h-3 w-3 shrink-0" />
                  {t.retentionWarningEmailSent}
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={busy}
              data-testid={`retention-restore-${notice.scope}-${notice.target_code}`}
              onClick={() =>
                notice.scope === "plan" ? onRestorePlan() : onRestoreModule(notice.target_code)
              }
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.retentionRestoreNowBtn}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
