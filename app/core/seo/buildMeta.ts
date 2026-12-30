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

function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

export function buildProductSeoMeta(detail: PublicProductDetail | null): MetaDescriptor[] {
  if (!detail) {
    return [
      { title: `Product Not Found — ${SEO_DEFAULTS.SITE_NAME}` },
      { name: "description", content: SEO_DEFAULTS.HUB_DESCRIPTION },
      { name: "robots", content: "noindex, nofollow" },
    ];
  }

  const { ui_config: ui, product, branch_stock: branchStock } = detail;
  const title = `${product.name} — ${ui.brand_name}`;
  const description =
    product.description || ui.seo_description || ui.tagline || SEO_DEFAULTS.HUB_DESCRIPTION;
  const hasStock = product.stock_qty > 0 || branchStock.some((row) => row.stock_qty > 0);
  const safeImageUrl = isSafeHttpUrl(product.image_url) ? product.image_url.trim() : null;

  return [
    { title },
    { name: "description", content: description },
    { name: "theme-color", content: ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT },
    { name: "robots", content: "index, follow" },
    { property: "og:type", content: "product" },
    { property: "og:site_name", content: ui.brand_name },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        sku: product.sku,
        description: product.description,
        brand: { "@type": "Brand", name: ui.brand_name },
        ...(product.category_name ? { category: product.category_name } : {}),
        ...(safeImageUrl ? { image: safeImageUrl } : {}),
        offers: {
          "@type": "Offer",
          price: (product.price_cents / 100).toFixed(2),
          priceCurrency: product.currency || "USD",
          availability: hasStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
      },
    },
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
  const baseTitle = post.seo_title?.trim() || post.title;
  const title =
    baseTitle.includes(ui.brand_name) || baseTitle.includes(" — ")
      ? baseTitle
      : `${baseTitle} — ${ui.brand_name}`;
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
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.title,
        description: post.seo_description || post.excerpt,
        author: { "@type": "Person", name: post.author_name },
        publisher: { "@type": "Organization", name: ui.brand_name },
        datePublished: post.published_at,
      },
    },
  ];
}

export function buildAdminSeoMeta(section: string): MetaDescriptor[] {
  return [
    { title: `${section} — Admin · ${SEO_DEFAULTS.SITE_NAME}` },
    { name: "robots", content: "noindex, nofollow" },
  ];
}
