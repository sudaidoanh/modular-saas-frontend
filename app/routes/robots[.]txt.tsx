import type { LoaderFunctionArgs } from "react-router";
import { APP_ROUTES } from "~/core/constants";
import { resolveRequestOrigin } from "~/core/tenant/tenantHost";

export function buildRobotsTxt(origin: string): string {
  const normalizedOrigin = origin.replace(/\/+$/, "");
  return [
    "User-agent: *",
    `Allow: ${APP_ROUTES.HOME}`,
    `Disallow: ${APP_ROUTES.ADMIN}`,
    `Disallow: ${APP_ROUTES.LOGIN}`,
    `Disallow: ${APP_ROUTES.CHECKOUT}`,
    `Disallow: ${APP_ROUTES.MY_PORTAL}`,
    "",
    `Sitemap: ${normalizedOrigin}/sitemap.xml`,
    "",
  ].join("\n");
}

export async function loader({ request }: LoaderFunctionArgs): Promise<Response> {
  const origin = resolveRequestOrigin(request);
  const body = buildRobotsTxt(origin);
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
