import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { NotificationEvent, NotificationSeverity } from "~/core/schemas";

export interface NotificationBellProps {
  connected: boolean;
  notifications: NotificationEvent[];
  unreadCount: number;
  onMarkAllRead: () => Promise<void> | void;
  canMarkAllRead?: boolean;
}

function severityBarClass(severity: NotificationSeverity): string {
  if (severity === "success") return "bg-emerald-500";
  if (severity === "warning") return "bg-amber-500";
  if (severity === "error") return "bg-red-500";
  return "bg-sky-500";
}

function formatCreatedAt(iso: string): string {
  return iso.replace("T", " ").slice(0, 19);
}

export function NotificationBell({
  connected,
  notifications,
  unreadCount,
  onMarkAllRead,
  canMarkAllRead = true,
}: NotificationBellProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [marking, setMarking] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  async function handleMarkAllRead() {
    setMarking(true);
    try {
      await onMarkAllRead();
    } finally {
      setMarking(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        data-testid="notification-bell-btn"
        aria-label={`${t.notificationsTitle} (${connected ? t.notificationsLive : t.notificationsOffline}${unreadCount > 0 ? `, ${unreadCount}` : ""})`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
      >
        <Bell className="h-4 w-4" />
        <span
          data-testid="ws-status-dot"
          title={connected ? t.notificationsLive : t.notificationsOffline}
          className={`absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full ring-2 ring-white ${
            connected ? "bg-emerald-500" : "bg-amber-400"
          }`}
        />
        {unreadCount > 0 && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -right-1.5 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 py-0.5 font-mono text-[10px] font-bold leading-none text-white"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          data-testid="notification-popover"
          role="dialog"
          aria-label={t.notificationsTitle}
          className="fixed inset-x-4 top-14 z-50 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-stone-900">{t.notificationsTitle}</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                  connected ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    connected ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {connected ? t.notificationsLive : t.notificationsOffline}
              </span>
            </div>
            {canMarkAllRead && (
              <button
                type="button"
                data-testid="notification-mark-read-btn"
                disabled={marking || unreadCount === 0}
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-teal-700 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {t.notificationsMarkAllRead}
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-stone-100 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-stone-500">{t.notificationsEmpty}</p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  data-testid={`notification-item-${item.id}`}
                  className={`flex gap-2.5 px-3.5 py-2.5 ${item.read ? "bg-white" : "bg-teal-50/40"}`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 w-1 shrink-0 self-stretch rounded-full ${severityBarClass(
                      item.severity
                    )}`}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-stone-900">{item.title}</p>
                      <span className="shrink-0 font-mono text-[10px] text-stone-400">
                        {formatCreatedAt(item.created_at)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-stone-600">{item.message}</p>
                    <span className="inline-block rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                      {item.event_type}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
