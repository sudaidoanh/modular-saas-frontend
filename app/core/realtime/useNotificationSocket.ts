import { useCallback, useEffect, useRef, useState } from "react";
import { realtimeApi } from "~/core/api/domainApis";
import { REALTIME_LIMITS, WS_CLOSE_CODES } from "~/core/constants";
import type { NotificationEvent } from "~/core/schemas";
import {
  buildWsUrl,
  isValidNotification,
  mergeToastsAndClearEvicted,
  parseWsFrame,
  prependNotification,
  type UseNotificationSocketOptions,
  type UseNotificationSocketResult,
} from "./wsHelpers";

export type { UseNotificationSocketOptions, UseNotificationSocketResult } from "./wsHelpers";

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
  const generationRef = useRef(0);
  const wsEpochRef = useRef(0);

  const clearToastTimers = useCallback(() => {
    toastTimersRef.current.forEach((timer) => clearTimeout(timer));
    toastTimersRef.current.clear();
  }, []);

  const dismissToast = useCallback((id: string) => {
    clearTimeout(toastTimersRef.current.get(id));
    toastTimersRef.current.delete(id);
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((item: NotificationEvent) => {
    setToasts((prev) => mergeToastsAndClearEvicted(prev, item, toastTimersRef.current));
    clearTimeout(toastTimersRef.current.get(item.id));
    toastTimersRef.current.set(
      item.id,
      setTimeout(() => {
        toastTimersRef.current.delete(item.id);
        if (mountedRef.current) setToasts((prev) => prev.filter((entry) => entry.id !== item.id));
      }, REALTIME_LIMITS.TOAST_TTL_MS)
    );
  }, []);

  const refresh = useCallback(async () => {
    if (!token || !enabled || (realm === "tenant" && !companySlug)) return;
    const reqGen = generationRef.current;
    const startWsEpoch = wsEpochRef.current;
    try {
      const res =
        realm === "platform"
          ? await realtimeApi.listPlatformNotifications(token)
          : await realtimeApi.listTenantNotifications(token);
      if (!mountedRef.current || reqGen !== generationRef.current) return;
      if (wsEpochRef.current !== startWsEpoch) return;
      setNotifications(res.notifications.slice(0, REALTIME_LIMITS.MAX_NOTIFICATIONS));
      setUnreadCount(res.unread_count);
    } catch {
      // Non-fatal: WS snapshot or next refresh will reconcile
    }
  }, [token, enabled, realm, companySlug]);

  const markAllRead = useCallback(async () => {
    if (!token || !enabled || (realm === "tenant" && !companySlug)) return;
    const reqGen = generationRef.current;
    try {
      if (realm === "platform") await realtimeApi.markPlatformNotificationsRead(token);
      else await realtimeApi.markTenantNotificationsRead(token);
      if (!mountedRef.current || reqGen !== generationRef.current) return;
      setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch {
      // Keep existing state on transient error
    }
  }, [token, enabled, realm, companySlug]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearToastTimers();
    };
  }, [clearToastTimers]);

  useEffect(() => {
    generationRef.current += 1;
    wsEpochRef.current = 0;
    clearToastTimers();
    setConnected(false);
    setNotifications([]);
    setUnreadCount(0);
    setToasts([]);

    if (typeof window === "undefined") return;
    if (!enabled || !token || (realm === "tenant" && !companySlug)) return;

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
        const msg = disposed ? null : parseWsFrame(event.data);
        if (!msg) return;
        if (msg.type === "connected") {
          wsEpochRef.current += 1;
          setConnected(true);
          if (Array.isArray(msg.notifications)) {
            setNotifications(msg.notifications.slice(0, REALTIME_LIMITS.MAX_NOTIFICATIONS));
          }
          if (typeof msg.unread_count === "number") setUnreadCount(msg.unread_count);
        } else if (msg.type === "notification" && isValidNotification(msg.notification)) {
          wsEpochRef.current += 1;
          const item = msg.notification;
          setNotifications((prev) => prependNotification(prev, item));
          setUnreadCount((prev) =>
            typeof msg.unread_count === "number" ? msg.unread_count : prev + 1
          );
          pushToast(item);
        } else if (msg.type === "read_all") {
          wsEpochRef.current += 1;
          setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
          setUnreadCount(0);
        }
      };
      ws.onclose = (event: CloseEvent) => {
        if (disposed) return;
        setConnected(false);
        if (event.code === WS_CLOSE_CODES.UNAUTHORIZED || event.code === WS_CLOSE_CODES.FORBIDDEN) {
          return;
        }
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
  }, [enabled, token, realm, companySlug, refresh, pushToast, clearToastTimers]);

  return { connected, notifications, unreadCount, toasts, dismissToast, markAllRead, refresh };
}
