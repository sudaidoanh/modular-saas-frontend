import { Link } from "react-router";
import { AlertTriangle, MailCheck } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { RetentionNotice } from "~/core/schemas";

export function RetentionCountdownBanner({ notices }: { notices: RetentionNotice[] }) {
  const { t } = useLocale();
  const activeNotices = notices.filter((notice) => notice.status === "pending_deletion");
  if (activeNotices.length === 0) return null;

  return (
    <div
      role="alert"
      data-testid="retention-countdown-banner"
      className="mb-5 rounded-xl border border-red-200 bg-gradient-to-r from-amber-50 via-red-50 to-amber-50 p-4 text-xs text-red-950 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div className="space-y-1.5">
            <p className="font-semibold text-red-900">{t.retentionBannerTitle}</p>
            <ul className="space-y-1">
              {activeNotices.map((notice) => (
                <li
                  key={`${notice.scope}-${notice.target_code}`}
                  className="flex flex-wrap items-center gap-2"
                >
                  <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-red-800">
                    {notice.scope === "plan" ? t.retentionScopePlan : t.retentionScopeModule}
                  </span>
                  <span className="font-semibold text-stone-900">{notice.target_name}</span>
                  <span className="text-red-800">
                    — <strong>{notice.days_remaining}</strong> {t.retentionDaysRemainingLabel} (
                    {t.retentionPurgeAfterLabel}:{" "}
                    <span className="font-mono">{notice.purge_after.slice(0, 10)}</span>)
                  </span>
                  {notice.warning_email_sent && (
                    <span
                      data-testid={`retention-email-sent-${notice.target_code}`}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-900"
                    >
                      <MailCheck className="h-3 w-3 shrink-0" />
                      {t.retentionWarningEmailSent}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Link
          to={APP_ROUTES.ADMIN_BILLING}
          className="shrink-0 rounded-lg bg-red-700 px-3 py-1.5 font-semibold text-white transition hover:bg-red-800"
        >
          {t.retentionManageRestoreLink}
        </Link>
      </div>
    </div>
  );
}
