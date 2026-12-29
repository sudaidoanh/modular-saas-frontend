import { describe, expect, it } from "vitest";
import { buildAdminSeoMeta, buildHomeSeoMeta } from "~/core/seo/buildMeta";
import type { PortalBundle } from "~/core/schemas";

const MOCK_BUNDLE: PortalBundle = {
  company: {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "kuro-group",
    name: "Kuro Commerce Group",
    industry: "fashion",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    enabled_modules: ["commerce", "accounting", "hrm", "lookup", "blog", "async_jobs"],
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
    dashboard_panels: [],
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
});
