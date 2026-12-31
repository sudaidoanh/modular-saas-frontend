import React from "react";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
  useRouteLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { ColorSchemeScript, MantineProvider, mantineHtmlProps } from "@mantine/core";
import { DatesProvider } from "@mantine/dates";
import { Notifications } from "@mantine/notifications";
import "./app.css";
import "@mantine/core/styles.layer.css";
import "@mantine/dates/styles.layer.css";
import "@mantine/notifications/styles.layer.css";
import "dayjs/locale/en";
import "dayjs/locale/vi";
import { AuthProvider } from "~/core/auth/AuthContext";
import { LocaleProvider, useLocale } from "~/core/i18n/LocaleContext";
import { readLocaleFromRequest } from "~/core/tenant/tenantHost";
import { mantineTheme } from "~/core/theme/mantineTheme";
import { HttpErrorBridge } from "~/core/ui/HttpErrorBridge";

export async function loader({ request }: LoaderFunctionArgs) {
  return { locale: readLocaleFromRequest(request) };
}

function LocaleDatesBridge({ children }: { children: React.ReactNode }) {
  const { locale } = useLocale();
  return <DatesProvider settings={{ locale, firstDayOfWeek: 1 }}>{children}</DatesProvider>;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const rootData = useRouteLoaderData<typeof loader>("root");
  const locale = rootData?.locale ?? "en";

  return (
    <html lang={locale} {...mantineHtmlProps}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <ColorSchemeScript defaultColorScheme="light" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <Meta />
        <Links />
      </head>
      <body className="antialiased">
        <MantineProvider theme={mantineTheme} defaultColorScheme="light">
          <Notifications position="top-right" zIndex={1000} autoClose={6000} />
          {children}
        </MantineProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function AppRoot() {
  const loaderData = useLoaderData<typeof loader>();

  return (
    <LocaleProvider initialLocale={loaderData?.locale}>
      <LocaleDatesBridge>
        <AuthProvider>
          <HttpErrorBridge />
          <Outlet />
        </AuthProvider>
      </LocaleDatesBridge>
    </LocaleProvider>
  );
}
