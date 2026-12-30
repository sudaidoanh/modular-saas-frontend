import type { MetaDescriptor } from "react-router";
import { SEO_DEFAULTS } from "../constants";
import type { PortalBundle, PublicBlogDetail, PublicProductDetail } from "../schemas";
import type { HostMode } from "../tenant/tenantHost";

/** Serialize a JSON-LD object safely for inline <script type="application/ld+json">. */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildHomeSeoMeta(
  hostMode: HostMode,
  portal: PortalBundle | null
): MetaDescriptor[] {
  if (hostMode.kind === "company" && portal) {
    const ui = portal.ui_config;
    const title = ui.seo_title || `${ui.brand_name} — ${SEO_DEFAULTS.SITE_NAME}`;
    const description = ui.seo_description || ui.tagline || SEO_DEFAULTS.HUB_DESCRIPTION;
    return [
      { title },
      { name: "description", content: description },
      { name: "keywords", content: ui.seo_keywords || portal.company.industry },
      { name: "theme-color", content: ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT },
      { name: "robots", content: "index, follow" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: ui.brand_name },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ];
  }

  if (hostMode.kind === "platform") {
    return [
      { title: SEO_DEFAULTS.PLATFORM_TITLE },
      { name: "description", content: SEO_DEFAULTS.PLATFORM_DESCRIPTION },
      { name: "robots", content: "noindex, nofollow" },
    ];
  }

  return [
    { title: SEO_DEFAULTS.HUB_TITLE },
    { name: "description", content: SEO_DEFAULTS.HUB_DESCRIPTION },
    { name: "robots", content: "index, follow" },
    { property: "og:title", content: SEO_DEFAULTS.HUB_TITLE },
    { property: "og:description", content: SEO_DEFAULTS.HUB_DESCRIPTION },
  ];
}

export function buildProductSeoMeta(detail: PublicProductDetail | null): MetaDescriptor[] {
  if (!detail) {
    return [
      { title: `Product Not Found — ${SEO_DEFAULTS.SITE_NAME}` },
      { name: "description", content: SEO_DEFAULTS.HUB_DESCRIPTION },
      { name: "robots", content: "noindex, nofollow" },
    ];
  }

  const { ui_config: ui, product } = detail;
  const title = `${product.name} — ${ui.brand_name}`;
  const description =
    product.description || ui.seo_description || ui.tagline || SEO_DEFAULTS.HUB_DESCRIPTION;

  return [
    { title },
    { name: "description", content: description },
    { name: "theme-color", content: ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT },
    { name: "robots", content: "index, follow" },
    { property: "og:type", content: "product" },
    { property: "og:site_name", content: ui.brand_name },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
  ];
}

export function buildBlogSeoMeta(detail: PublicBlogDetail | null): MetaDescriptor[] {
  if (!detail) {
    return [
      { title: `Article Not Found — ${SEO_DEFAULTS.SITE_NAME}` },
      { name: "description", content: SEO_DEFAULTS.HUB_DESCRIPTION },
      { name: "robots", content: "noindex, nofollow" },
    ];
  }

  const { ui_config: ui, post } = detail;
  const title = post.seo_title || `${post.title} — ${ui.brand_name}`;
  const description =
    post.seo_description || post.excerpt || ui.seo_description || SEO_DEFAULTS.HUB_DESCRIPTION;

  return [
    { title },
    { name: "description", content: description },
    { name: "theme-color", content: ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT },
    { name: "robots", content: "index, follow" },
    { property: "og:type", content: "article" },
    { property: "og:site_name", content: ui.brand_name },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
  ];
}

export function buildAdminSeoMeta(section: string): MetaDescriptor[] {
  return [
    { title: `${section} — Admin · ${SEO_DEFAULTS.SITE_NAME}` },
    { name: "robots", content: "noindex, nofollow" },
  ];
}
