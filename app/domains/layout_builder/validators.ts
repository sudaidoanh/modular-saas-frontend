import { APP_ROUTES } from "~/core/constants";
import type { CustomPage, CustomPageSection, CustomPageSectionType } from "~/core/schemas";

const BUILTIN_STOREFRONT_PATHS = new Set<string>([
  APP_ROUTES.HOME,
  APP_ROUTES.PUBLIC_CATALOG,
  APP_ROUTES.PUBLIC_LOOKUP,
  APP_ROUTES.PUBLIC_BLOG,
  APP_ROUTES.MY_PORTAL,
  APP_ROUTES.CHECKOUT,
  APP_ROUTES.LOGIN,
]);

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function uniqueSlug(base: string, existing: CustomPage[], excludeId?: string): string {
  const clean = normalizeSlug(base) || "page";
  const taken = new Set(existing.filter((p) => p.id !== excludeId).map((p) => p.slug));
  if (!taken.has(clean)) return clean;
  let suffix = 2;
  while (taken.has(`${clean}-${suffix}`)) {
    suffix += 1;
  }
  return `${clean}-${suffix}`;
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

/**
 * Returns true if the nav target is a valid external/hash URL, a built-in storefront route,
 * or points to an existing Custom Page (/pages/<slug>). Returns false for unknown internal
 * /... paths that would 404.
 */
export function isKnownStorefrontPath(rawPath: string, customPages: CustomPage[]): boolean {
  const trimmed = rawPath.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith("#") ||
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed) ||
    /^tel:/i.test(trimmed)
  ) {
    return true;
  }
  if (!trimmed.startsWith("/")) return true;

  const pathname = trimmed.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (BUILTIN_STOREFRONT_PATHS.has(pathname)) return true;

  const pagesPrefix = `${APP_ROUTES.PAGES_BASE}/`;
  if (pathname.startsWith(pagesPrefix)) {
    const slug = pathname.slice(pagesPrefix.length);
    return Boolean(slug) && customPages.some((p) => p.slug === slug);
  }
  return false;
}

export function createEmptySection(type: CustomPageSectionType): CustomPageSection {
  const id = `sec-${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case "hero":
      return {
        id,
        type,
        heading: "Welcome to Our Story",
        heading_vi: "Chào mừng đến với câu chuyện của chúng tôi",
        body: "Share your mission, craftsmanship, and promise to customers.",
        body_vi: "Chia sẻ sứ mệnh, chất lượng và cam kết với khách hàng.",
        cta_label: "Explore Catalog",
        cta_label_vi: "Khám phá sản phẩm",
        cta_href: APP_ROUTES.PUBLIC_CATALOG,
      };
    case "rich_text":
      return {
        id,
        type,
        heading: "Details & Information",
        heading_vi: "Thông tin chi tiết",
        body: "Write structured paragraphs or bullet points starting with '- '.",
        body_vi: "Viết đoạn văn hoặc danh sách gạch đầu dòng bắt đầu bằng '- '.",
      };
    case "cards":
      return {
        id,
        type,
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
      };
    case "cta_banner":
      return {
        id,
        type,
        heading: "Ready to Get Started?",
        heading_vi: "Sẵn sàng bắt đầu?",
        body: "Browse our full collection or visit a branch near you.",
        body_vi: "Khám phá toàn bộ sản phẩm hoặc ghé thăm chi nhánh gần nhất.",
        cta_label: "Shop Now",
        cta_label_vi: "Mua sắm ngay",
        cta_href: APP_ROUTES.PUBLIC_CATALOG,
      };
    case "branches":
      return {
        id,
        type,
        heading: "Our Branches",
        heading_vi: "Hệ thống chi nhánh",
        body: "Visit any of our active locations.",
        body_vi: "Ghé thăm các chi nhánh đang hoạt động của chúng tôi.",
      };
    case "products":
      return {
        id,
        type,
        heading: "Featured Collection",
        heading_vi: "Bộ sưu tập nổi bật",
        body: "",
        body_vi: "",
        category_slug: "",
      };
  }
}

export function createStarterCustomPage(
  slug: string,
  title?: string,
  titleVi?: string
): CustomPage {
  const displayTitle = title?.trim() || titleFromSlug(slug) || "Custom Page";
  return {
    id: `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    slug,
    title: displayTitle,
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
