import { APP_ROUTES, RESERVED_PAGE_SLUGS } from "~/core/constants";
import {
  CUSTOM_PAGE_SLUG_REGEX,
  type CustomPage,
  type CustomPageSection,
  type CustomPageSectionType,
} from "~/core/schemas";
import { isSafeHref } from "~/core/tenant/tenantHost";

export { RESERVED_PAGE_SLUGS };

const BUILTIN_STOREFRONT_PATHS = new Set<string>([
  APP_ROUTES.HOME,
  APP_ROUTES.PUBLIC_CATALOG,
  APP_ROUTES.PUBLIC_LOOKUP,
  APP_ROUTES.PUBLIC_BLOG,
  APP_ROUTES.MY_PORTAL,
  APP_ROUTES.CHECKOUT,
  APP_ROUTES.LOGIN,
  APP_ROUTES.ADMIN,
]);

const BUILTIN_STOREFRONT_PREFIXES = [
  `${APP_ROUTES.PRODUCTS_BASE}/`,
  `${APP_ROUTES.BLOG_BASE}/`,
  `${APP_ROUTES.ADMIN}/`,
];

export type NavTargetStatus = "valid" | "draft_page" | "not_found" | "unsafe_url";
export type CustomPageSlugError = "invalid" | "reserved" | "duplicate" | null;

export function isReservedPageSlug(slug: string): boolean {
  return RESERVED_PAGE_SLUGS.has(slug.trim().toLowerCase());
}

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ensureUniqueSlug(base: string, existing: CustomPage[], excludeId?: string): string {
  let clean = normalizeSlug(base) || "page";
  if (isReservedPageSlug(clean)) clean = `${clean}-page`;
  const taken = new Set(existing.filter((p) => p.id !== excludeId).map((p) => p.slug));
  if (!taken.has(clean)) return clean;
  let suffix = 2;
  while (taken.has(`${clean}-${suffix}`) || isReservedPageSlug(`${clean}-${suffix}`)) {
    suffix += 1;
  }
  return `${clean}-${suffix}`;
}

export const uniqueSlug = ensureUniqueSlug;

export function getCustomPageSlugError(page: CustomPage, pages: CustomPage[]): CustomPageSlugError {
  const slug = page.slug.trim();
  if (!CUSTOM_PAGE_SLUG_REGEX.test(slug)) return "invalid";
  if (isReservedPageSlug(slug)) return "reserved";
  if (pages.some((p) => p.id !== page.id && p.slug.trim() === slug)) return "duplicate";
  return null;
}

export function deriveSlugFromPath(rawPath: string): string {
  const stripped = rawPath
    .trim()
    .split(/[?#]/)[0]
    .replace(/^\/+/, "")
    .replace(/^pages\//i, "");
  return normalizeSlug(stripped) || "custom-page";
}

export function titleFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Classify a storefront navigation link for 404, unpublished draft, or unsafe protocol warnings. */
export function inspectNavTarget(rawPath: string, customPages: CustomPage[]): NavTargetStatus {
  const trimmed = rawPath.trim();
  if (!trimmed) return "not_found";
  if (!isSafeHref(trimmed)) return "unsafe_url";
  if (!trimmed.startsWith("/")) return "valid";

  const pathname = trimmed.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (BUILTIN_STOREFRONT_PATHS.has(pathname)) return "valid";
  if (
    BUILTIN_STOREFRONT_PREFIXES.some((p) => pathname.startsWith(p) && pathname.length > p.length)
  ) {
    return "valid";
  }

  const pagesPrefix = `${APP_ROUTES.PAGES_BASE}/`;
  if (pathname.startsWith(pagesPrefix)) {
    const slug = pathname.slice(pagesPrefix.length);
    const match = slug ? customPages.find((p) => p.slug === slug) : undefined;
    if (match) return match.published ? "valid" : "draft_page";
  }
  return "not_found";
}

export function isKnownStorefrontPath(rawPath: string, customPages: CustomPage[]): boolean {
  return inspectNavTarget(rawPath, customPages) === "valid";
}

const SECTION_TEMPLATES: Record<CustomPageSectionType, Omit<CustomPageSection, "id" | "type">> = {
  hero: {
    heading: "Welcome to Our Story",
    heading_vi: "Chào mừng đến với câu chuyện của chúng tôi",
    body: "Share your mission, craftsmanship, and promise to customers.",
    body_vi: "Chia sẻ sứ mệnh, chất lượng và cam kết với khách hàng.",
    cta_label: "Explore Catalog",
    cta_label_vi: "Khám phá sản phẩm",
    cta_href: APP_ROUTES.PUBLIC_CATALOG,
  },
  rich_text: {
    heading: "Details & Information",
    heading_vi: "Thông tin chi tiết",
    body: "Write structured paragraphs or bullet points starting with '- '.",
    body_vi: "Viết đoạn văn hoặc danh sách gạch đầu dòng bắt đầu bằng '- '.",
  },
  cards: {
    heading: "Why Choose Us",
    heading_vi: "Vì sao chọn chúng tôi",
    body: "",
    body_vi: "",
    items: [
      {
        title: "Quality Guaranteed",
        title_vi: "Cam kết chất lượng",
        description: "Every order is inspected across our branches.",
        description_vi: "Mọi đơn hàng đều được kiểm định tại chi nhánh.",
      },
      {
        title: "Fast Support",
        title_vi: "Hỗ trợ nhanh chóng",
        description: "Dedicated customer service in English and Vietnamese.",
        description_vi: "Đội ngũ chăm sóc khách hàng song ngữ Anh - Việt.",
      },
    ],
  },
  cta_banner: {
    heading: "Ready to Get Started?",
    heading_vi: "Sẵn sàng bắt đầu?",
    body: "Browse our full collection or visit a branch near you.",
    body_vi: "Khám phá toàn bộ sản phẩm hoặc ghé thăm chi nhánh gần nhất.",
    cta_label: "Shop Now",
    cta_label_vi: "Mua sắm ngay",
    cta_href: APP_ROUTES.PUBLIC_CATALOG,
  },
  branches: {
    heading: "Our Branches",
    heading_vi: "Hệ thống chi nhánh",
    body: "Visit any of our active locations.",
    body_vi: "Ghé thăm các chi nhánh đang hoạt động của chúng tôi.",
  },
  products: {
    heading: "Featured Collection",
    heading_vi: "Bộ sưu tập nổi bật",
    body: "",
    body_vi: "",
    category_slug: "",
  },
};

export function createEmptySection(type: CustomPageSectionType): CustomPageSection {
  const id = `sec-${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const tpl = SECTION_TEMPLATES[type];
  return { id, type, ...tpl, ...(tpl.items ? { items: tpl.items.map((i) => ({ ...i })) } : {}) };
}

export function createStarterCustomPage(
  slug: string,
  title?: string,
  titleVi?: string
): CustomPage {
  return {
    id: `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    slug,
    title: title?.trim() || titleFromSlug(slug) || "Custom Page",
    title_vi: titleVi?.trim() || "",
    subtitle: "",
    subtitle_vi: "",
    seo_title: "",
    seo_title_vi: "",
    seo_description: "",
    seo_description_vi: "",
    published: true,
    sections: [createEmptySection("hero"), createEmptySection("rich_text")],
  };
}
