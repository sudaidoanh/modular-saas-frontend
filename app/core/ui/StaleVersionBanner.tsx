import { AlertTriangle, RefreshCw } from "lucide-react";
import { useLocale } from "../i18n/LocaleContext";

export interface StaleVersionBannerProps {
  message?: string;
  onReload: () => void | Promise<void>;
  reloading?: boolean;
}

export function StaleVersionBanner({
  message,
  onReload,
  reloading = false,
}: StaleVersionBannerProps) {
  const { t } = useLocale();

  return (
    <div
      role="alert"
      data-testid="stale-version-banner"
      className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-xs sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 ring-1 ring-amber-300">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold text-amber-950">{t.staleVersionTitle}</p>
          <p className="text-xs leading-relaxed text-amber-900">
            {message || t.staleVersionMessage}
          </p>
        </div>
      </div>
      <button
        type="button"
        disabled={reloading}
        onClick={() => void onReload()}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-400 bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50"
      >
        <RefreshCw
          className={`h-3.5 w-3.5 shrink-0 ${reloading ? "animate-spin" : ""}`}
          aria-hidden="true"
        />
        {t.reloadLatest}
      </button>
    </div>
  );
}
