import { describe, expect, it } from "vitest";
import {
  buildAdminSeoMeta,
  buildBlogSeoMeta,
  buildHomeSeoMeta,
  buildProductSeoMeta,
  buildPublicSectionSeoMeta,
  serializeJsonLd,
} from "~/core/seo/buildMeta";
import type { PortalBundle, PublicBlogDetail, PublicProductDetail } from "~/core/schemas";

const MOCK_BUNDLE: PortalBundle = {
  company: {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "kuro-group",
    name: "Kuro Commerce Group",
    industry: "fashion",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    enabled_modules: ["commerce", "accounting", "hrm", "lookup", "blog", "async_jobs"],
    version_lock: 1,
  },
  cloud_provider: "local",
  ui_config: {
    company_id: "11111111-1111-1111-1111-111111111111",
    slug: "kuro-group",
    industry: "fashion",
    schema_name: "company_kuro_group",
    brand_name: "Kuro Commerce Group",
    tagline: "Multi-branch fashion & lifestyle enterprise",
    accent_color: "#C2410C",
    surface_theme: "warm",
    seo_title: "Kuro Commerce Group — Flagship Storefront & Verification",
    seo_description: "Enterprise multi-branch fashion catalog, blog, and paid verification.",
    seo_keywords: "kuro group, fashion, verification",
    header_menu: [],
    homepage_blocks: [],
    sidebar_items: [],
    show_storefront_sidebar: true,
    storefront_sidebar: [],
    custom_pages: [],
    home_featured_limit: 4,
    home_blog_limit: 3,
    home_lookup_limit: 3,
    dashboard_panels: [],
    translations: {},
    version_lock: 1,
    updated_at: "2026-12-30T00:00:00Z",
  },
  branches: [],
  categories: [],
  products: [],
  blog_posts: [],
  lookup_records: [],
};

describe("Dynamic per-company SEO meta builder", () => {
  it("emits company-specific SSR title, description, og tags, and theme-color", () => {
    const tags = buildHomeSeoMeta({ kind: "company", slug: "kuro-group" }, MOCK_BUNDLE);
    expect(tags).toContainEqual({
      title: "Kuro Commerce Group — Flagship Storefront & Verification",
    });
    expect(tags).toContainEqual({
      name: "description",
      content: "Enterprise multi-branch fashion catalog, blog, and paid verification.",
    });
    expect(tags).toContainEqual({ name: "theme-color", content: "#C2410C" });
    expect(tags).toContainEqual({ property: "og:site_name", content: "Kuro Commerce Group" });
  });

  it("marks platform console and admin routes as noindex", () => {
    expect(buildHomeSeoMeta({ kind: "platform" }, null)).toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    });
    expect(buildAdminSeoMeta("Plan & 1% Billing")).toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    });
  });

  it("emits product SSR SEO meta tags with og:type=product and handles null fallback", () => {
    const productDetail: PublicProductDetail = {
      company: MOCK_BUNDLE.company,
      ui_config: MOCK_BUNDLE.ui_config,
      product: {
        id: "prod-1",
        branch_id: "b-1",
        category_id: "cat-1",
        category_name: "Apparel",
        category_slug: "apparel",
        sku: "KURO-TEE-01",
        name: "Kuro Heavyweight Tee",
        description: "Organic heavyweight cotton tee built for daily wear.",
        price_cents: 4900,
        currency: "USD",
        stock_qty: 12,
        image_url: "https://example.com/tee.jpg",
        translations: {},
        is_active: true,
        version_lock: 1,
      },
      branch_stock: [
        { branch_id: "b-1", branch_name: "HQ Flagship", city: "Ho Chi Minh City", stock_qty: 12 },
      ],
    };

    const tags = buildProductSeoMeta(productDetail);
    expect(tags).toContainEqual({ title: "Kuro Heavyweight Tee — Kuro Commerce Group" });
    expect(tags).toContainEqual({
      name: "description",
      content: "Organic heavyweight cotton tee built for daily wear.",
    });
    expect(tags).toContainEqual({ property: "og:type", content: "product" });
    expect(tags).toContainEqual({
      property: "og:title",
      content: "Kuro Heavyweight Tee — Kuro Commerce Group",
    });
    expect(tags).toContainEqual({
      property: "og:description",
      content: "Organic heavyweight cotton tee built for daily wear.",
    });
    expect(tags).toContainEqual({ name: "theme-color", content: "#C2410C" });
    expect(tags).toContainEqual({ name: "robots", content: "index, follow" });
    const productLd = tags.find((tag) => "script:ld+json" in tag) as
      { "script:ld+json": Record<string, unknown> } | undefined;
    expect(productLd?.["script:ld+json"]).toMatchObject({
      "@type": "Product",
      sku: "KURO-TEE-01",
      name: "Kuro Heavyweight Tee",
    });

    expect(buildProductSeoMeta(null)).toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    });
  });

  it("emits blog SSR SEO meta tags with og:type=article and handles null fallback", () => {
    const blogDetail: PublicBlogDetail = {
      company: MOCK_BUNDLE.company,
      ui_config: MOCK_BUNDLE.ui_config,
      post: {
        id: "post-1",
        slug: "autumn-launch",
        title: "Autumn Collection Launch",
        excerpt: "Summary of the autumn release.",
        content_md: "# Autumn",
        seo_title: "Autumn Collection Launch — Official Editorial",
        seo_description: "Explore our new multi-branch autumn collection.",
        author_name: "Kuro Editorial",
        is_published: true,
        translations: {},
        version_lock: 1,
        published_at: "2026-12-30T00:00:00Z",
      },
    };

    const tags = buildBlogSeoMeta(blogDetail);
    expect(tags).toContainEqual({ title: "Autumn Collection Launch — Official Editorial" });
    expect(tags).toContainEqual({
      name: "description",
      content: "Explore our new multi-branch autumn collection.",
    });
    expect(tags).toContainEqual({ property: "og:type", content: "article" });
    expect(tags).toContainEqual({
      property: "og:title",
      content: "Autumn Collection Launch — Official Editorial",
    });
    expect(tags).toContainEqual({
      property: "og:description",
      content: "Explore our new multi-branch autumn collection.",
    });
    expect(tags).toContainEqual({ name: "theme-color", content: "#C2410C" });
    expect(tags).toContainEqual({ name: "robots", content: "index, follow" });

    const fallbackTitleTags = buildBlogSeoMeta({
      ...blogDetail,
      post: { ...blogDetail.post, seo_title: "", seo_description: "" },
    });
    expect(fallbackTitleTags).toContainEqual({
      title: "Autumn Collection Launch — Kuro Commerce Group",
    });
    expect(fallbackTitleTags).toContainEqual({
      name: "description",
      content: "Summary of the autumn release.",
    });

    const plainSeoTitleTags = buildBlogSeoMeta({
      ...blogDetail,
      post: { ...blogDetail.post, seo_title: "Autumn Collection Launch" },
    });
    expect(plainSeoTitleTags).toContainEqual({
      title: "Autumn Collection Launch — Kuro Commerce Group",
    });
    const blogLd = plainSeoTitleTags.find((tag) => "script:ld+json" in tag) as
      { "script:ld+json": Record<string, unknown> } | undefined;
    expect(blogLd?.["script:ld+json"]).toMatchObject({
      "@type": "Article",
      headline: "Autumn Collection Launch",
    });

    expect(buildBlogSeoMeta(null)).toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    });
  });

  it("serializes JSON-LD and escapes '<' to \\u003c to prevent </script> XSS injection", () => {
    const payload = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Malicious </script><script>alert(1)</script> Tee",
      description: "Contains <!-- comment --> and <img src=x>",
    };
    const serialized = serializeJsonLd(payload);
    expect(serialized).not.toContain("<");
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script>");
    expect(serialized).toContain("\\u003cscript>");
    expect(JSON.parse(serialized)).toEqual(payload);
  });

  it("emits og:locale (vi_VN / en_US) and localized product seo_title/seo_description", () => {
    const viHome = buildHomeSeoMeta({ kind: "company", slug: "kuro-group" }, MOCK_BUNDLE, "vi");
    expect(viHome).toContainEqual({ property: "og:locale", content: "vi_VN" });

    const enSection = buildPublicSectionSeoMeta(MOCK_BUNDLE, "Product Catalog", "All items", "en");
    expect(enSection).toContainEqual({ title: "Product Catalog — Kuro Commerce Group" });
    expect(enSection).toContainEqual({ property: "og:locale", content: "en_US" });

    const viSection = buildPublicSectionSeoMeta(MOCK_BUNDLE, "Danh mục Sản phẩm", "Tất cả", "vi");
    expect(viSection).toContainEqual({ title: "Danh mục Sản phẩm — Kuro Commerce Group" });
    expect(viSection).toContainEqual({ property: "og:locale", content: "vi_VN" });

    const viProduct = buildProductSeoMeta(
      {
        company: MOCK_BUNDLE.company,
        ui_config: MOCK_BUNDLE.ui_config,
        product: {
          id: "prod-1",
          branch_id: null,
          category_id: null,
          category_name: null,
          category_slug: null,
          sku: "KURO-TEE-01",
          name: "Áo thun Kuro",
          description: "Mô tả ngắn",
          seo_title: "Áo thun Kuro Cao cấp",
          seo_description: "SEO mô tả tiếng Việt",
          price_cents: 4900,
          currency: "USD",
          stock_qty: 5,
          translations: {},
          is_active: true,
          version_lock: 1,
        },
        branch_stock: [],
      },
      "vi"
    );
    expect(viProduct).toContainEqual({ title: "Áo thun Kuro Cao cấp — Kuro Commerce Group" });
    expect(viProduct).toContainEqual({ name: "description", content: "SEO mô tả tiếng Việt" });
    expect(viProduct).toContainEqual({ property: "og:locale", content: "vi_VN" });
  });
});
