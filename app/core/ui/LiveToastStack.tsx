import { X } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { NotificationEvent, NotificationSeverity } from "~/core/schemas";

export interface LiveToastStackProps {
  toasts: NotificationEvent[];
  onDismiss: (id: string) => void;
}

function severityCardClass(severity: NotificationSeverity): string {
  if (severity === "success") return "border-emerald-300 bg-emerald-50/95 text-emerald-950";
  if (severity === "warning") return "border-amber-300 bg-amber-50/95 text-amber-950";
  if (severity === "error") return "border-red-300 bg-red-50/95 text-red-950";
  return "border-sky-300 bg-white/95 text-stone-900";
}

function severityAccentBar(severity: NotificationSeverity): string {
  if (severity === "success") return "bg-emerald-500";
  if (severity === "warning") return "bg-amber-500";
  if (severity === "error") return "bg-red-500";
  return "bg-sky-500";
}

export function LiveToastStack({ toasts, onDismiss }: LiveToastStackProps) {
  const { t } = useLocale();
  if (toasts.length === 0) return null;

  return (
    <div
      data-testid="live-toast-stack"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-testid={`live-toast-${toast.id}`}
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border p-3 shadow-lg backdrop-blur-xs ${severityCardClass(
            toast.severity
          )}`}
        >
          <span
            aria-hidden="true"
            className={`mt-0.5 w-1 shrink-0 self-stretch rounded-full ${severityAccentBar(
              toast.severity
            )}`}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-semibold">{toast.title}</p>
            <p className="text-[11px] leading-snug opacity-85">{toast.message}</p>
            <span className="inline-block rounded bg-black/5 px-1.5 py-0.5 font-mono text-[10px]">
              {toast.event_type}
            </span>
          </div>
          <button
            type="button"
            aria-label={t.notificationsDismiss}
            onClick={() => onDismiss(toast.id)}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-70 hover:bg-black/5 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
