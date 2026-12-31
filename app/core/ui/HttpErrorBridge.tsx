import { useEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { APP_ROUTES, HTTP_ERROR_EVENT, STORAGE_KEYS, adminAuditTracePath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import {
  highlightAndFocusValidationFields,
  localizeHttpErrorMessage,
  localizeValidationError,
  type HttpErrorEventDetail,
} from "./HttpErrorFormatter";
import { RequestIdBadgeView, type RequestIdBadgeLabels } from "./RequestIdBadge";

function buildErrorToastMessage(
  text: string,
  requestId: string | undefined,
  labels: RequestIdBadgeLabels,
  canTrace: boolean,
  onTrace: (id: string) => void
): ReactNode {
  if (!requestId) return text;
  return (
    <Stack gap={4}>
      <Text size="xs">{text}</Text>
      <RequestIdBadgeView
        requestId={requestId}
        showLabel
        labels={labels}
        onTrace={canTrace ? onTrace : undefined}
      />
    </Stack>
  );
}

export function HttpErrorBridge() {
  const { locale, t } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();

  const ctxRef = useRef({ locale, t, pathname: location.pathname, navigate });
  ctxRef.current = { locale, t, pathname: location.pathname, navigate };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleHttpError = (event: Event) => {
      const detail = (event as CustomEvent<HttpErrorEventDetail>).detail;
      if (!detail || typeof detail.status !== "number") return;

      const { locale: curLocale, t: curT, pathname, navigate: nav } = ctxRef.current;
      const { status, message, fieldErrors = [], suppressAuthRedirect, requestId } = detail;
      const canTrace = pathname === APP_ROUTES.ADMIN || pathname.startsWith(`${APP_ROUTES.ADMIN}/`);
      const handleTrace = (id: string) => nav(adminAuditTracePath(id));
      const badgeLabels: RequestIdBadgeLabels = {
        requestIdLabel: curT.requestIdLabel,
        copyRequestId: curT.copyRequestId,
        requestIdCopied: curT.requestIdCopied,
        traceRequestId: curT.traceRequestId,
      };

      if (status === 401) {
        if (suppressAuthRedirect || pathname === APP_ROUTES.LOGIN) return;
        window.localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
        notifications.show({
          color: "red",
          autoClose: 6000,
          title: curT.http401Title,
          message: localizeHttpErrorMessage(message, 401, curLocale, curT),
        });
        nav(APP_ROUTES.LOGIN, { replace: true, state: { from: pathname } });
        return;
      }

      if (status === 403) {
        if (pathname === APP_ROUTES.FORBIDDEN) return;
        nav(APP_ROUTES.FORBIDDEN, { state: { from: pathname, detail: message, requestId } });
        return;
      }

      if (status === 409) {
        const text = localizeHttpErrorMessage(message, 409, curLocale, curT);
        notifications.show({
          color: "orange",
          autoClose: 6000,
          title: curT.http409Title,
          message: buildErrorToastMessage(text, requestId, badgeLabels, canTrace, handleTrace),
        });
        return;
      }

      if (status === 422) {
        highlightAndFocusValidationFields(fieldErrors, curLocale, curT);
        const localizedSummary =
          fieldErrors.length > 0
            ? fieldErrors
                .map((err) => {
                  const text = localizeValidationError(err, curLocale, curT);
                  return err.field ? `${err.field}: ${text}` : text;
                })
                .join(" • ")
            : localizeHttpErrorMessage(message, 422, curLocale, curT);
        notifications.show({
          color: "red",
          autoClose: 6000,
          title: curT.http422Title,
          message: buildErrorToastMessage(
            localizedSummary || curT.http422Message,
            requestId,
            badgeLabels,
            canTrace,
            handleTrace
          ),
        });
        return;
      }

      if (status === 429) {
        const text = localizeHttpErrorMessage(message, 429, curLocale, curT);
        notifications.show({
          color: "orange",
          autoClose: 6000,
          title: curT.http429Title,
          message: buildErrorToastMessage(text, requestId, badgeLabels, canTrace, handleTrace),
        });
        return;
      }

      if (status === 400 || status === 413) {
        const text = localizeHttpErrorMessage(message, status, curLocale, curT);
        notifications.show({
          color: "red",
          autoClose: 6000,
          title: curT.http400Title,
          message: buildErrorToastMessage(text, requestId, badgeLabels, canTrace, handleTrace),
        });
        return;
      }

      if (status >= 500) {
        const text = localizeHttpErrorMessage(message, status, curLocale, curT);
        notifications.show({
          color: "red",
          autoClose: 8000,
          title: curT.http500Title,
          message: buildErrorToastMessage(text, requestId, badgeLabels, canTrace, handleTrace),
        });
      }
    };

    window.addEventListener(HTTP_ERROR_EVENT, handleHttpError);
    return () => window.removeEventListener(HTTP_ERROR_EVENT, handleHttpError);
  }, []);

  return null;
}
