import { useCallback, useEffect, useRef, useState } from "react";
import { realtimeApi } from "~/core/api/domainApis";
import { API_ENDPOINTS, REALTIME_LIMITS, WS_CLOSE_CODES } from "~/core/constants";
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
interface WsFrame {
  type?: string;
  unread_count?: number;
  notifications?: NotificationEvent[];
  notification?: NotificationEvent;
}

function buildWsUrl(realm: "platform" | "tenant", token: string, slug?: string): string | null {
  const base = (import.meta.env.VITE_API_BASE || "http://localhost:8000")
    .replace(/^http/i, "ws")
    .replace(/\/+$/, "");
  const q = `?token=${encodeURIComponent(token)}`;
  if (realm === "platform") return `${base}${API_ENDPOINTS.WS_PLATFORM}${q}`;
  return slug ? `${base}${API_ENDPOINTS.WS_TENANT_BASE}/${encodeURIComponent(slug)}${q}` : null;
}
function prependUnique(list: NotificationEvent[], item: NotificationEvent, limit: number) {
  return [item, ...list.filter((entry) => entry.id !== item.id)].slice(0, limit);
}

export function useNotificationSocket({
  realm,
  companySlug,
  token,
  enabled = true,
}: UseNotificationSocketOptions): UseNotificationSocketResult {
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState<NotificationEvent[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState<NotificationEvent[]>([]);
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const mountedRef = useRef(true);

  const dismissToast = useCallback((id: string) => {
    clearTimeout(toastTimersRef.current.get(id));
    toastTimersRef.current.delete(id);
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((item: NotificationEvent) => {
    setToasts((prev) => prependUnique(prev, item, REALTIME_LIMITS.MAX_TOASTS));
    clearTimeout(toastTimersRef.current.get(item.id));
    toastTimersRef.current.set(
      item.id,
      setTimeout(() => {
        toastTimersRef.current.delete(item.id);
        setToasts((prev) => prev.filter((entry) => entry.id !== item.id));
      }, REALTIME_LIMITS.TOAST_TTL_MS)
    );
  }, []);

  const refresh = useCallback(async () => {
    if (!token || !enabled || (realm === "tenant" && !companySlug)) return;
    try {
      const res =
        realm === "platform"
          ? await realtimeApi.listPlatformNotifications(token)
          : await realtimeApi.listTenantNotifications(token);
      if (!mountedRef.current) return;
      setNotifications(res.notifications.slice(0, REALTIME_LIMITS.MAX_NOTIFICATIONS));
      setUnreadCount(res.unread_count);
    } catch {
      // Non-fatal: WS snapshot or next refresh will reconcile
    }
  }, [token, enabled, realm, companySlug]);

  const markAllRead = useCallback(async () => {
    if (!token) return;
    try {
      if (realm === "platform") await realtimeApi.markPlatformNotificationsRead(token);
      else await realtimeApi.markTenantNotificationsRead(token);
      if (!mountedRef.current) return;
      setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch {
      // Keep current state on transient failure
    }
  }, [token, realm]);

  useEffect(() => {
    mountedRef.current = true;
    const timers = toastTimersRef.current;
    return () => {
      mountedRef.current = false;
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!enabled || !token || (realm === "tenant" && !companySlug)) {
      setConnected(false);
      return;
    }

    let disposed = false;
    let attempt = 0;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    void refresh();
    const wsUrl = buildWsUrl(realm, token, companySlug);
    if (!wsUrl || typeof WebSocket === "undefined") return;
    const connect = () => {
      if (disposed) return;
      const ws = new WebSocket(wsUrl);
      socket = ws;
      ws.onopen = () => {
        if (disposed) return;
        attempt = 0;
        setConnected(true);
      };
      ws.onmessage = (event: MessageEvent) => {
        if (disposed || typeof event.data !== "string") return;
        let msg: WsFrame;
        try {
          msg = JSON.parse(event.data) as WsFrame;
        } catch {
          return;
        }
        if (msg.type === "connected") {
          setConnected(true);
          if (Array.isArray(msg.notifications))
            setNotifications(msg.notifications.slice(0, REALTIME_LIMITS.MAX_NOTIFICATIONS));
          if (typeof msg.unread_count === "number") setUnreadCount(msg.unread_count);
        } else if (msg.type === "notification" && msg.notification) {
          const item = msg.notification;
          setNotifications((p) => prependUnique(p, item, REALTIME_LIMITS.MAX_NOTIFICATIONS));
          setUnreadCount((p) => (typeof msg.unread_count === "number" ? msg.unread_count : p + 1));
          pushToast(item);
        } else if (msg.type === "read_all") {
          setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
          setUnreadCount(0);
        }
      };
      ws.onclose = (event: CloseEvent) => {
        if (disposed) return;
        setConnected(false);
        if (event.code === WS_CLOSE_CODES.UNAUTHORIZED || event.code === WS_CLOSE_CODES.FORBIDDEN)
          return;
        const delays = REALTIME_LIMITS.RECONNECT_DELAYS_MS;
        reconnectTimer = setTimeout(connect, delays[Math.min(attempt++, delays.length - 1)]);
      };
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket) {
        socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
        socket.close();
      }
      setConnected(false);
    };
  }, [enabled, token, realm, companySlug, refresh, pushToast]);

  return { connected, notifications, unreadCount, toasts, dismissToast, markAllRead, refresh };
}
