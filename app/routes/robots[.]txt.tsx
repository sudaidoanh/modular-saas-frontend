import type { LoaderFunctionArgs } from "react-router";
import { APP_ROUTES } from "~/core/constants";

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

function resolveRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const protocol = forwardedProto ? `${forwardedProto.split(",")[0].trim()}:` : url.protocol;
  const host = forwardedHost ? forwardedHost.split(",")[0].trim() : url.host;
  return `${protocol}//${host}`;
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
