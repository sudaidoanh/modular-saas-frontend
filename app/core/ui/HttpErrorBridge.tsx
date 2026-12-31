import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { notifications } from "@mantine/notifications";
import { APP_ROUTES, HTTP_ERROR_EVENT, STORAGE_KEYS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import {
  highlightAndFocusValidationFields,
  localizeHttpErrorMessage,
  localizeValidationError,
  type HttpErrorEventDetail,
} from "./HttpErrorFormatter";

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
      const { status, message, fieldErrors = [], suppressAuthRedirect } = detail;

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
        nav(APP_ROUTES.FORBIDDEN, { state: { from: pathname, detail: message } });
        return;
      }

      if (status === 409) {
        notifications.show({
          color: "orange",
          autoClose: 6000,
          title: curT.http409Title,
          message: localizeHttpErrorMessage(message, 409, curLocale, curT),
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
          message: localizedSummary || curT.http422Message,
        });
        return;
      }

      if (status === 400) {
        notifications.show({
          color: "red",
          autoClose: 6000,
          title: curT.http400Title,
          message: localizeHttpErrorMessage(message, 400, curLocale, curT),
        });
      }
    };

    window.addEventListener(HTTP_ERROR_EVENT, handleHttpError);
    return () => window.removeEventListener(HTTP_ERROR_EVENT, handleHttpError);
  }, []);

  return null;
}
