import { API_ENDPOINTS, REALTIME_LIMITS } from "~/core/constants";
import type { NotificationEvent } from "~/core/schemas";

export interface UseNotificationSocketOptions {
  realm: "platform" | "tenant";
  companySlug?: string;
  token: string | null;
  enabled?: boolean;
}

export interface UseNotificationSocketResult {
  connected: boolean;
  notifications: NotificationEvent[];
  unreadCount: number;
  toasts: NotificationEvent[];
  dismissToast: (id: string) => void;
  markAllRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

export interface WsFrame {
  type?: string;
  unread_count?: number;
  notifications?: NotificationEvent[];
  notification?: NotificationEvent;
}

export function buildWsUrl(
  realm: "platform" | "tenant",
  token: string,
  slug?: string
): string | null {
  const base = (import.meta.env.VITE_API_BASE || "http://localhost:8000")
    .replace(/^http/i, "ws")
    .replace(/\/+$/, "");
  const query = `?token=${encodeURIComponent(token)}`;
  if (realm === "platform") return `${base}${API_ENDPOINTS.WS_PLATFORM}${query}`;
  return slug ? `${base}${API_ENDPOINTS.WS_TENANT_BASE}/${encodeURIComponent(slug)}${query}` : null;
}

export function isValidNotification(value: unknown): value is NotificationEvent {
  return Boolean(
    value && typeof value === "object" && typeof (value as NotificationEvent).id === "string"
  );
}

export function parseWsFrame(raw: unknown): WsFrame | null {
  if (typeof raw !== "string") return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as WsFrame;
  } catch {
    return null;
  }
}

export function prependNotification(list: NotificationEvent[], item: NotificationEvent) {
  return [item, ...list.filter((entry) => entry.id !== item.id)].slice(
    0,
    REALTIME_LIMITS.MAX_NOTIFICATIONS
  );
}

export function mergeToastsAndClearEvicted(
  prev: NotificationEvent[],
  item: NotificationEvent,
  timers: Map<string, ReturnType<typeof setTimeout>>
): NotificationEvent[] {
  const merged = [item, ...prev.filter((entry) => entry.id !== item.id)];
  for (const evicted of merged.slice(REALTIME_LIMITS.MAX_TOASTS)) {
    clearTimeout(timers.get(evicted.id));
    timers.delete(evicted.id);
  }
  return merged.slice(0, REALTIME_LIMITS.MAX_TOASTS);
}
