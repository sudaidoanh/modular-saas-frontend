import { Building2, Kanban, MessageSquare, RefreshCw } from "lucide-react";
import { APP_ROUTES, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { NotificationEvent } from "~/core/schemas";
import { hubUrl } from "~/core/tenant/tenantHost";
import { NotificationBell } from "~/core/ui/NotificationBell";

export type PlatformConsoleTab = "overview" | "kanban" | "chat";

interface PlatformConsoleHeaderProps {
  activeTab: PlatformConsoleTab;
  connected: boolean;
  notifications: NotificationEvent[];
  unreadCount: number;
  onMarkAllRead: () => void | Promise<void>;
  onTabChange: (tab: PlatformConsoleTab) => void;
  onRefresh: () => void;
  onLogout: () => void;
}

export function PlatformConsoleHeader({
  activeTab,
  connected,
  notifications,
  unreadCount,
  onMarkAllRead,
  onTabChange,
  onRefresh,
  onLogout,
}: PlatformConsoleHeaderProps) {
  const { t } = useLocale();

  return (
    <>
      <header className="max-w-full overflow-x-clip border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-900 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-stone-900">{t.platformTitle}</h1>
              <p className="truncate font-mono text-xs text-stone-500">
                {SUBDOMAINS.PLATFORM}
                {SUBDOMAINS.LOCALHOST_SUFFIX}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <NotificationBell
              connected={connected}
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkAllRead={onMarkAllRead}
            />
            <LanguageSwitcher />
            <a
              href={hubUrl(APP_ROUTES.HOME)}
              className="shrink-0 whitespace-nowrap rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.platformHub}
            </a>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" /> {t.refresh}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="shrink-0 whitespace-nowrap rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-medium text-white"
            >
              {t.signOut}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-wrap gap-2 px-4 pt-5 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange("overview")}
          data-testid="platform-tab-overview"
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === "overview"
              ? "bg-stone-900 text-white"
              : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          {t.platformTabOverview}
        </button>
        <button
          type="button"
          onClick={() => onTabChange("kanban")}
          data-testid="platform-tab-kanban"
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === "kanban"
              ? "bg-teal-700 text-white"
              : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Kanban className="h-3.5 w-3.5" />
          {t.platformTabKanban}
        </button>
        <button
          type="button"
          onClick={() => onTabChange("chat")}
          data-testid="platform-tab-chat"
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === "chat"
              ? "bg-stone-900 text-white"
              : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {t.platformTabChat}
        </button>
      </div>
    </>
  );
}
