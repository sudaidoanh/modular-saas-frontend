import type { MetaDescriptor } from "react-router";
import { SEO_DEFAULTS } from "../constants";
import type { PortalBundle, PublicBlogDetail, PublicProductDetail } from "../schemas";
import type { HostMode } from "../tenant/tenantHost";

/** Serialize a JSON-LD object safely for inline <script type="application/ld+json">. */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function toOgLocale(locale?: "en" | "vi"): string {
  return locale === "vi" ? "vi_VN" : "en_US";
}

function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

function notFoundMeta(label: string): MetaDescriptor[] {
  return [
    { title: `${label} — ${SEO_DEFAULTS.SITE_NAME}` },
    { name: "description", content: SEO_DEFAULTS.HUB_DESCRIPTION },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function resolvePageTitle(rawTitle: string, brand: string): string {
  return rawTitle.includes(brand) || rawTitle.includes(" — ") ? rawTitle : `${rawTitle} — ${brand}`;
}

function socialTags(
  type: "website" | "product" | "article",
  siteName: string,
  title: string,
  description: string,
  accent: string | undefined,
  locale?: "en" | "vi",
  robots = "index, follow"
): MetaDescriptor[] {
  return [
    { title },
    { name: "description", content: description },
    { name: "theme-color", content: accent || SEO_DEFAULTS.DEFAULT_ACCENT },
    { name: "robots", content: robots },
    { property: "og:type", content: type },
    { property: "og:locale", content: toOgLocale(locale) },
    { property: "og:site_name", content: siteName },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
  ];
}

export function buildHomeSeoMeta(
  hostMode: HostMode,
  portal: PortalBundle | null,
  locale?: "en" | "vi"
): MetaDescriptor[] {
  if (hostMode.kind === "company" && portal) {
    const ui = portal.ui_config;
    const title = ui.seo_title || `${ui.brand_name} — ${SEO_DEFAULTS.SITE_NAME}`;
    const description = ui.seo_description || ui.tagline || SEO_DEFAULTS.HUB_DESCRIPTION;
    return [
      ...socialTags("website", ui.brand_name, title, description, ui.accent_color, locale),
      { name: "keywords", content: ui.seo_keywords || portal.company.industry },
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
    { property: "og:locale", content: toOgLocale(locale) },
    { property: "og:title", content: SEO_DEFAULTS.HUB_TITLE },
    { property: "og:description", content: SEO_DEFAULTS.HUB_DESCRIPTION },
  ];
}

export function buildPublicSectionSeoMeta(
  portal: PortalBundle | null,
  sectionTitle: string,
  sectionDescription: string,
  locale?: "en" | "vi"
): MetaDescriptor[] {
  const brand = portal?.ui_config.brand_name || SEO_DEFAULTS.SITE_NAME;
  const title = `${sectionTitle} — ${brand}`;
  const description =
    sectionDescription || portal?.ui_config.seo_description || SEO_DEFAULTS.HUB_DESCRIPTION;
  return socialTags(
    "website",
    brand,
    title,
    description,
    portal?.ui_config.accent_color,
    locale,
    portal ? "index, follow" : "noindex, nofollow"
  );
}

export function buildProductSeoMeta(
  detail: PublicProductDetail | null,
  locale?: "en" | "vi"
): MetaDescriptor[] {
  if (!detail) return notFoundMeta("Product Not Found");
  const { ui_config: ui, product, branch_stock: branchStock } = detail;
  const title = resolvePageTitle(product.seo_title?.trim() || product.name, ui.brand_name);
  const description =
    product.seo_description?.trim() ||
    product.description ||
    ui.seo_description ||
    ui.tagline ||
    SEO_DEFAULTS.HUB_DESCRIPTION;
  const hasStock = product.stock_qty > 0 || branchStock.some((row) => row.stock_qty > 0);
  const safeImageUrl = isSafeHttpUrl(product.image_url) ? product.image_url.trim() : null;
  return [
    ...socialTags("product", ui.brand_name, title, description, ui.accent_color, locale),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        sku: product.sku,
        description,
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

export function buildBlogSeoMeta(
  detail: PublicBlogDetail | null,
  locale?: "en" | "vi"
): MetaDescriptor[] {
  if (!detail) return notFoundMeta("Article Not Found");
  const { ui_config: ui, post } = detail;
  const title = resolvePageTitle(post.seo_title?.trim() || post.title, ui.brand_name);
  const description =
    post.seo_description || post.excerpt || ui.seo_description || SEO_DEFAULTS.HUB_DESCRIPTION;
  return [
    ...socialTags("article", ui.brand_name, title, description, ui.accent_color, locale),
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
