import type { MetaDescriptor } from "react-router";
import { SEO_DEFAULTS } from "../constants";
import type {
  PortalBundle,
  PublicBlogDetail,
  PublicCustomPage,
  PublicProductDetail,
} from "../schemas";
import type { HostMode } from "../tenant/tenantHost";

type Loc = "en" | "vi";
type Meta = MetaDescriptor[];

/** Serialize a JSON-LD object safely for inline <script type="application/ld+json">. */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

const ogLoc = (l?: Loc) => (l === "vi" ? "vi_VN" : "en_US");
const pick = (...v: Array<string | null | undefined>) => v.find((s) => s?.trim())?.trim() || "";
const isHttp = (u: string | null | undefined): u is string => /^https?:\/\//.test(u?.trim() ?? "");
const pageTitle = (raw: string, brand: string) =>
  raw.includes(brand) || raw.includes(" — ") ? raw : `${raw} — ${brand}`;

function notFoundMeta(label: string): Meta {
  return [
    { title: `${label} — ${SEO_DEFAULTS.SITE_NAME}` },
    { name: "description", content: SEO_DEFAULTS.HUB_DESCRIPTION },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function tags(
  type: "website" | "product" | "article",
  site: string,
  title: string,
  desc: string,
  accent?: string,
  loc?: Loc,
  robots = "index, follow"
): Meta {
  return [
    { title },
    { name: "description", content: desc },
    { name: "theme-color", content: accent || SEO_DEFAULTS.DEFAULT_ACCENT },
    { name: "robots", content: robots },
    { property: "og:type", content: type },
    { property: "og:locale", content: ogLoc(loc) },
    { property: "og:site_name", content: site },
    { property: "og:title", content: title },
    { property: "og:description", content: desc },
  ];
}

export function buildHomeSeoMeta(host: HostMode, portal: PortalBundle | null, loc?: Loc): Meta {
  if (host.kind === "company" && portal) {
    const ui = portal.ui_config;
    const title = ui.seo_title || `${ui.brand_name} — ${SEO_DEFAULTS.SITE_NAME}`;
    const desc = pick(ui.seo_description, ui.tagline, SEO_DEFAULTS.HUB_DESCRIPTION);
    return [
      ...tags("website", ui.brand_name, title, desc, ui.accent_color, loc),
      { name: "keywords", content: ui.seo_keywords || portal.company.industry },
    ];
  }
  if (host.kind === "platform") {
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
    { property: "og:locale", content: ogLoc(loc) },
    { property: "og:title", content: SEO_DEFAULTS.HUB_TITLE },
    { property: "og:description", content: SEO_DEFAULTS.HUB_DESCRIPTION },
  ];
}

export function buildPublicSectionSeoMeta(
  portal: PortalBundle | null,
  secTitle: string,
  secDesc: string,
  loc?: Loc
): Meta {
  const ui = portal?.ui_config;
  const brand = ui?.brand_name || SEO_DEFAULTS.SITE_NAME;
  const desc = pick(secDesc, ui?.seo_description, SEO_DEFAULTS.HUB_DESCRIPTION);
  const robots = portal ? "index, follow" : "noindex, nofollow";
  return tags("website", brand, `${secTitle} — ${brand}`, desc, ui?.accent_color, loc, robots);
}

export function buildProductSeoMeta(detail: PublicProductDetail | null, loc?: Loc): Meta {
  if (!detail) return notFoundMeta("Product Not Found");
  const { ui_config: ui, product: p, branch_stock: stock } = detail;
  const title = pageTitle(pick(p.seo_title, p.name), ui.brand_name);
  const desc = pick(
    p.seo_description,
    p.description,
    ui.seo_description,
    ui.tagline,
    SEO_DEFAULTS.HUB_DESCRIPTION
  );
  const hasStock = p.stock_qty > 0 || stock.some((row) => row.stock_qty > 0);
  const safeImg = isHttp(p.image_url) ? p.image_url.trim() : null;
  return [
    ...tags("product", ui.brand_name, title, desc, ui.accent_color, loc),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        sku: p.sku,
        description: desc,
        brand: { "@type": "Brand", name: ui.brand_name },
        ...(p.category_name ? { category: p.category_name } : {}),
        ...(safeImg ? { image: safeImg } : {}),
        offers: {
          "@type": "Offer",
          price: (p.price_cents / 100).toFixed(2),
          priceCurrency: p.currency || "USD",
          availability: hasStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
      },
    },
  ];
}

export function buildBlogSeoMeta(detail: PublicBlogDetail | null, loc?: Loc): Meta {
  if (!detail) return notFoundMeta("Article Not Found");
  const { ui_config: ui, post } = detail;
  const title = pageTitle(pick(post.seo_title, post.title), ui.brand_name);
  const desc = pick(
    post.seo_description,
    post.excerpt,
    ui.seo_description,
    SEO_DEFAULTS.HUB_DESCRIPTION
  );
  return [
    ...tags("article", ui.brand_name, title, desc, ui.accent_color, loc),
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

export function buildCustomPageSeoMeta(detail: PublicCustomPage | null, loc?: Loc): Meta {
  if (!detail) return notFoundMeta("Page Not Found");
  const { ui_config: ui, page: p } = detail;
  const brand = (loc && ui.translations?.[loc]?.brand_name?.trim()) || ui.brand_name;
  const vi = loc === "vi";
  const raw = pick(...(vi ? [p.seo_title_vi, p.title_vi] : []), p.seo_title, p.title);
  const fallbackDesc = pick(ui.seo_description, ui.tagline, SEO_DEFAULTS.HUB_DESCRIPTION);
  const desc = pick(
    ...(vi ? [p.seo_description_vi, p.subtitle_vi] : []),
    p.seo_description,
    p.subtitle,
    fallbackDesc
  );
  return tags("website", brand, pageTitle(raw, brand), desc, ui.accent_color, loc);
}

export function buildAdminSeoMeta(section: string): Meta {
  return [
    { title: `${section} — Admin · ${SEO_DEFAULTS.SITE_NAME}` },
    { name: "robots", content: "noindex, nofollow" },
  ];
}
