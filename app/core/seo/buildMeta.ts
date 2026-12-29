import type { MetaDescriptor } from "react-router";
import { SEO_DEFAULTS } from "../constants";
import type { PortalBundle } from "../schemas";
import type { HostMode } from "../tenant/tenantHost";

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

export function buildAdminSeoMeta(section: string): MetaDescriptor[] {
  return [
    { title: `${section} — Admin · ${SEO_DEFAULTS.SITE_NAME}` },
    { name: "robots", content: "noindex, nofollow" },
  ];
}
