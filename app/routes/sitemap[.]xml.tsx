import type { LoaderFunctionArgs } from "react-router";
import { publicSeoApi } from "~/core/api/domainApis";
import { APP_ROUTES } from "~/core/constants";
import type { SitemapData } from "~/core/schemas";
import { detectHostModeFromHost } from "~/core/tenant/tenantHost";

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildUrlEntry(loc: string, lastmod?: string): string {
  const lines = ["  <url>", `    <loc>${escapeXml(loc)}</loc>`];
  if (lastmod) {
    lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
  }
  lines.push("  </url>");
  return lines.join("\n");
}

export function buildSitemapXml(origin: string, data: SitemapData | null): string {
  const normalizedOrigin = origin.replace(/\/+$/, "");
  const entries: string[] = [
    buildUrlEntry(`${normalizedOrigin}${APP_ROUTES.HOME}`, data?.updated_at),
  ];

  if (data) {
    for (const product of data.product_skus) {
      entries.push(
        buildUrlEntry(
          `${normalizedOrigin}${APP_ROUTES.PRODUCTS_BASE}/${encodeURIComponent(product.sku)}`,
          product.updated_at
        )
      );
    }

    for (const post of data.blog_slugs) {
      entries.push(
        buildUrlEntry(
          `${normalizedOrigin}${APP_ROUTES.BLOG_BASE}/${encodeURIComponent(post.slug)}`,
          post.published_at
        )
      );
    }
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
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
  const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const hostMode = detectHostModeFromHost(hostHeader);
  const origin = resolveRequestOrigin(request);

  let sitemapData: SitemapData | null = null;
  if (hostMode.kind === "company") {
    try {
      sitemapData = await publicSeoApi.getSitemapData(hostMode.slug);
    } catch {
      sitemapData = null;
    }
  }

  const xml = buildSitemapXml(origin, sitemapData);
  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}
