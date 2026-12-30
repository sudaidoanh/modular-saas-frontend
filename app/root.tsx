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
import { AuthProvider } from "~/core/auth/AuthContext";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import { readLocaleFromRequest } from "~/core/tenant/tenantHost";
import "./app.css";

export async function loader({ request }: LoaderFunctionArgs) {
  return { locale: readLocaleFromRequest(request) };
}

export function Layout({ children }: { children: React.ReactNode }) {
  const rootData = useRouteLoaderData<typeof loader>("root");
  const locale = rootData?.locale ?? "en";

  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <Meta />
        <Links />
      </head>
      <body className="bg-stone-50 text-stone-900 antialiased">
        {children}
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
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    </LocaleProvider>
  );
}
