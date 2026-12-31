import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { APP_ROUTES, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import {
  CustomPageSchema,
  type DashboardResponse,
  type PublicCustomPage,
  type SitemapData,
} from "~/core/schemas";
import { buildCustomPageSeoMeta } from "~/core/seo/buildMeta";
import { LayoutBuilderView } from "~/domains/layout_builder/LayoutBuilderView";
import {
  ensureUniqueSlug,
  inspectNavTarget,
  isKnownStorefrontPath,
  isReservedPageSlug,
} from "~/domains/layout_builder/validators";
import { CustomPageView } from "~/domains/storefront/CustomPageView";
import { loader as customPageLoader, meta as customPageMeta } from "~/routes/pages.$slug";
import { buildSitemapXml } from "~/routes/sitemap[.]xml";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockUpdateLayout = vi.fn();
const mockUploadLogo = vi.fn();
const mockListCategories = vi.fn();
const mockCreateOrder = vi.fn();
const mockGetCustomPage = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("react-router", async () => {
  const actual = await vi.importActual<typeof import("react-router")>("react-router");
  return {
    ...actual,
    useOutletContext: () => mockUseOutletContext(),
  };
});

vi.mock("~/core/api/domainApis", async () => {
  const actualErrors =
    await vi.importActual<typeof import("~/core/api/errors.api")>("~/core/api/errors.api");
  return {
    ...actualErrors,
    portalApi: {
      updateLayout: (...args: unknown[]) => mockUpdateLayout(...args),
      uploadLogo: (...args: unknown[]) => mockUploadLogo(...args),
    },
    commerceApi: {
      listCategories: (...args: unknown[]) => mockListCategories(...args),
      createOrder: (...args: unknown[]) => mockCreateOrder(...args),
    },
    publicSeoApi: {
      getCustomPage: (...args: unknown[]) => mockGetCustomPage(...args),
    },
  };
});

const BASE_DASHBOARD: DashboardResponse = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "fashion",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    max_branches: 20,
    module_discount_pct: 30,
    enabled_modules: ["commerce", "blog"],
  },
  branches: [],
  metrics: {},
  billing_summary: {
    current_billing_month: "2026-12",
    next_settlement_date: "2027-01-01",
    estimated_1pct_fee_cents: 0,
    unpaid_invoices: 0,
  },
  cloud: { provider: "local", secret_metadata: {} },
  ui_config: {
    company_id: "comp-1",
    slug: "kuro-group",
    industry: "fashion",
    schema_name: "company_kuro_group",
    brand_name: "Kuro Group",
    tagline: "Tailored Outerwear",
    accent_color: "#0F766E",
    surface_theme: "light",
    seo_title: "Kuro Group",
    seo_description: "Outerwear",
    seo_keywords: "kuro, fashion",
    header_menu: [{ label: "About", label_vi: "Giới thiệu", href: "/about" }],
    homepage_blocks: [],
    sidebar_items: [
      { id: "builder", label: "Portal Builder", path: "/admin/builder", enabled: true },
    ],
    show_storefront_sidebar: true,
    storefront_sidebar: [],
    custom_pages: [],
    home_featured_limit: 4,
    home_blog_limit: 3,
    home_lookup_limit: 3,
    dashboard_panels: [],
    translations: {},
    version_lock: 2,
    updated_at: "2026-12-30T00:00:00Z",
  },
  retention_notices: [],
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.LAYOUT_WRITE],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

const SAMPLE_CUSTOM_PAGE_RESPONSE: PublicCustomPage = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "fashion",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    enabled_modules: ["commerce", "blog"],
    version_lock: 2,
  },
  cloud_provider: "local",
  ui_config: {
    ...BASE_DASHBOARD.ui_config,
    header_menu: [
      { label: "Our Story", label_vi: "Câu chuyện", href: "/pages/our-story" },
      { label: "Catalog", label_vi: "Danh mục", href: APP_ROUTES.PUBLIC_CATALOG },
    ],
    storefront_sidebar: [
      {
        id: "home",
        label: "Overview",
        label_vi: "Tổng quan",
        path: APP_ROUTES.HOME,
        enabled: true,
      },
      {
        id: "story",
        label: "Our Story",
        label_vi: "Câu chuyện",
        path: "/pages/our-story",
        enabled: true,
      },
    ],
    custom_pages: [],
  },
  page: {
    id: "page-story",
    slug: "our-story",
    title: "Our Story",
    title_vi: "Câu chuyện thương hiệu",
    subtitle: "Craftsmanship across Vietnam",
    subtitle_vi: "Tinh hoa thủ công khắp Việt Nam",
    seo_title: "Our Story SEO",
    seo_title_vi: "Câu chuyện SEO",
    seo_description: "Discover Kuro ateliers",
    seo_description_vi: "Khám phá xưởng may Kuro",
    published: true,
    sections: [
      {
        id: "sec-hero",
        type: "hero",
        heading: "Crafted for Longevity",
        heading_vi: "Chế tác bền vững",
        body: "Every seam is finished by hand.",
        body_vi: "Mỗi đường may đều được hoàn thiện thủ công.",
        cta_label: "Browse Outerwear",
        cta_label_vi: "Xem áo khoác",
        cta_href: "/catalog?category=outerwear",
      },
      {
        id: "sec-rich",
        type: "rich_text",
        heading: "Atelier Standards",
        heading_vi: "Tiêu chuẩn xưởng may",
        body: "First paragraph of heritage.\n\n- Certified wool\n- Lifetime repair",
        body_vi: "Đoạn mở đầu di sản.\n\n- Len chứng nhận\n- Sửa chữa trọn đời",
      },
      {
        id: "sec-cards",
        type: "cards",
        heading: "Core Values",
        heading_vi: "Giá trị cốt lõi",
        body: "",
        items: [
          {
            title: "Natural Fibers",
            title_vi: "Sợi tự nhiên",
            description: "Sourced from ethical mills.",
            description_vi: "Nhập từ nhà máy bền vững.",
          },
        ],
      },
      {
        id: "sec-cta-unsafe",
        type: "cta_banner",
        heading: "Visit Our Studio",
        heading_vi: "Ghé thăm cửa hàng",
        body: "Book a private fitting today.",
        body_vi: "Đặt lịch thử đồ riêng ngay hôm nay.",
        cta_label: "Unsafe Link",
        cta_label_vi: "Liên kết không an toàn",
        cta_href: "javascript:alert(1)",
      },
      {
        id: "sec-cta-safe",
        type: "cta_banner",
        heading: "Shop Seasonal Drop",
        heading_vi: "Mua bộ sưu tập mới",
        body: "Limited edition run.",
        body_vi: "Phiên bản giới hạn.",
        cta_label: "Explore Catalog",
        cta_label_vi: "Khám phá danh mục",
        cta_href: "/catalog",
      },
      {
        id: "sec-branches",
        type: "branches",
        heading: "Our Boutiques",
        heading_vi: "Hệ thống cửa hàng",
        body: "",
      },
      {
        id: "sec-products",
        type: "products",
        heading: "Outerwear Selection",
        heading_vi: "Bộ sưu tập áo khoác",
        body: "",
        category_slug: "outerwear",
      },
    ],
  },
  branches: [
    {
      id: "br-1",
      code: "SGN-HQ",
      name: "Saigon Flagship",
      city: "Ho Chi Minh City",
      address: "123 Le Loi",
      manager_name: "Minh Tran",
      description: "",
      translations: {},
      is_headquarters: true,
      is_active: true,
      version_lock: 1,
      created_at: "2026-01-01T00:00:00Z",
    },
  ],
  categories: [
    {
      id: "cat-1",
      slug: "outerwear",
      name: "Outerwear",
      description: "",
      icon: "",
      sort_order: 1,
      is_visible: true,
      translations: {},
      version_lock: 1,
    },
  ],
  products: [
    {
      id: "prod-1",
      branch_id: "br-1",
      branch_name: "Saigon Flagship",
      category_id: "cat-1",
      category_name: "Outerwear",
      category_slug: "outerwear",
      sku: "KURO-COAT-1",
      name: "Atelier Wool Coat",
      description: "Double-breasted wool coat.",
      price_cents: 24000,
      currency: "USD",
      stock_qty: 6,
      image_url: "",
      translations: {},
      is_active: true,
      version_lock: 1,
    },
    {
      id: "prod-2",
      branch_id: "br-1",
      branch_name: "Saigon Flagship",
      category_id: "cat-2",
      category_name: "Accessories",
      category_slug: "accessories",
      sku: "KURO-TOTE-1",
      name: "Canvas Tote",
      description: "Heavyweight tote.",
      price_cents: 5500,
      currency: "USD",
      stock_qty: 12,
      image_url: "",
      translations: {},
      is_active: true,
      version_lock: 1,
    },
  ],
};

describe("Custom Pages CMS Builder, Smart Navigation Picker & SSR /pages/:slug", () => {
  const mockReloadDashboard = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockUseAuth.mockReturnValue({
      token: "test-jwt-token",
      user: {
        id: "u1",
        email: "owner@kuro.dev",
        full_name: "Kuro Owner",
        is_platform_admin: false,
        memberships: { "kuro-group": { role: "company_owner", branch_id: null } },
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    mockUseOutletContext.mockReturnValue({
      dashboard: BASE_DASHBOARD,
      reloadDashboard: mockReloadDashboard,
    });
    mockListCategories.mockResolvedValue(SAMPLE_CUSTOM_PAGE_RESPONSE.categories);
    mockUpdateLayout.mockResolvedValue({ ...BASE_DASHBOARD.ui_config, version_lock: 3 });
  });

  it("shows 404 guardrail for /about, converts it to /pages/about via 1-click Create Page, supports adding pages/sections & top-menu/sidebar links, and saves custom_pages", async () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <LayoutBuilderView />
        </LocaleProvider>
      </MemoryRouter>
    );

    // 404 warning appears for /about menu item
    const warning = screen.getByTestId("nav-404-warning");
    expect(warning).toHaveTextContent("Will return 404");

    // 1-click "Create Page" creates /pages/about, updates nav path, and expands the new page editor
    fireEvent.click(within(warning).getByRole("button", { name: /Create Page/i }));

    expect(screen.queryByTestId("nav-404-warning")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Menu path 1")).toHaveValue("/pages/about");
    expect(screen.getByTestId("custom-page-card-about")).toBeInTheDocument();

    // Create a second custom page via "+ New Custom Page"
    fireEvent.click(screen.getByRole("button", { name: /New Custom Page/i }));
    const newCard = screen.getByTestId("custom-page-card-about-us");
    expect(newCard).toBeInTheDocument();

    // Add a Products section inside the expanded page
    fireEvent.change(within(newCard).getByLabelText("Section Type"), {
      target: { value: "products" },
    });
    fireEvent.click(within(newCard).getByRole("button", { name: /Add Section/i }));

    // 1-click add to Top Menu & Sidebar
    fireEvent.click(within(newCard).getByRole("button", { name: "+ Top Menu" }));
    fireEvent.click(within(newCard).getByRole("button", { name: "+ Sidebar" }));

    // Save Configuration sends custom_pages, updated header_menu, and storefront_sidebar
    fireEvent.click(screen.getByRole("button", { name: "Save Configuration" }));

    await waitFor(() => {
      expect(mockUpdateLayout).toHaveBeenCalledWith(
        "test-jwt-token",
        expect.objectContaining({
          header_menu: expect.arrayContaining([
            expect.objectContaining({ label: "About", href: "/pages/about" }),
            expect.objectContaining({ href: "/pages/about-us" }),
          ]),
          storefront_sidebar: expect.arrayContaining([
            expect.objectContaining({ path: "/pages/about-us", enabled: true }),
          ]),
          custom_pages: expect.arrayContaining([
            expect.objectContaining({ slug: "about", published: true }),
            expect.objectContaining({
              slug: "about-us",
              sections: expect.arrayContaining([expect.objectContaining({ type: "products" })]),
            }),
          ]),
        })
      );
    });
  });

  it("renders CustomPageView across all 6 section types in EN and VI, filters unsafe hrefs, filters products by category, and adds to cart", async () => {
    mockGetCustomPage.mockResolvedValue(SAMPLE_CUSTOM_PAGE_RESPONSE);

    render(
      <MemoryRouter initialEntries={["/pages/our-story"]}>
        <LocaleProvider>
          <CustomPageView detail={SAMPLE_CUSTOM_PAGE_RESPONSE} />
        </LocaleProvider>
      </MemoryRouter>
    );

    // Hero, rich_text (paragraphs + bullets), cards, safe CTA banner, branches, filtered products
    expect(screen.getByRole("heading", { level: 1, name: "Our Story" })).toBeInTheDocument();
    expect(screen.getByText("Crafted for Longevity")).toBeInTheDocument();
    expect(screen.getByText("First paragraph of heritage.")).toBeInTheDocument();
    expect(screen.getByText("Certified wool")).toBeInTheDocument();
    expect(screen.getByText("Natural Fibers")).toBeInTheDocument();
    expect(screen.getAllByText("Saigon Flagship").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("123 Le Loi, Ho Chi Minh City")).toBeInTheDocument();
    expect(screen.getByText("HQ")).toBeInTheDocument();

    // Unsafe javascript: CTA link is NOT rendered, safe CTA link IS rendered
    expect(screen.queryByRole("link", { name: "Unsafe Link" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explore Catalog" })).toHaveAttribute(
      "href",
      "/catalog"
    );

    // Products section filtered by category_slug="outerwear" shows Coat, excludes Accessories Tote
    expect(screen.getByText("Atelier Wool Coat")).toBeInTheDocument();
    expect(screen.queryByText("Canvas Tote")).not.toBeInTheDocument();

    // Add to cart opens drawer, then close drawer before toggling language
    fireEvent.click(screen.getByRole("button", { name: "Add to Cart" }));
    expect(screen.getByText(/Proceed to Sandbox Checkout/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    // Active sidebar pill highlights /pages/our-story
    const sidebar = screen.getByTestId("storefront-sidebar");
    const activeSidebarLink = within(sidebar).getByRole("link", { name: "Our Story" });
    expect(activeSidebarLink).toHaveAttribute("aria-current", "page");

    // Switch to Vietnamese and verify bilingual rendering + header/sidebar label_vi preference
    fireEvent.click(screen.getByRole("button", { name: /Switch language/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Câu chuyện thương hiệu" })
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Chế tác bền vững")).toBeInTheDocument();
    expect(screen.getByText("Sợi tự nhiên")).toBeInTheDocument();
    expect(within(sidebar).getByRole("link", { name: "Câu chuyện" })).toBeInTheDocument();
    const headerNav = screen.getByRole("navigation", { name: "Header navigation" });
    expect(within(headerNav).getByRole("link", { name: "Câu chuyện" })).toBeInTheDocument();
  });

  it("renders clean 404 fallback card when custom page is missing or unpublished", () => {
    render(
      <MemoryRouter initialEntries={["/pages/missing"]}>
        <LocaleProvider>
          <CustomPageView detail={null} />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId("custom-page-404")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Page Not Found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Company Portal/i })).toHaveAttribute(
      "href",
      APP_ROUTES.HOME
    );
  });

  it("SSR pages.$slug loader & meta handle 200 localized SEO and 404 responses, and buildSitemapXml emits /pages/:slug", async () => {
    mockGetCustomPage.mockResolvedValueOnce(SAMPLE_CUSTOM_PAGE_RESPONSE);
    const req = new Request("http://kuro-group.localhost:5173/pages/our-story?lang=vi", {
      headers: { host: "kuro-group.localhost:5173" },
    });
    const okRes = await customPageLoader({
      request: req,
      params: { slug: "our-story" },
      context: {},
      url: new URL(req.url),
      pattern: "/pages/:slug",
    });
    expect(mockGetCustomPage).toHaveBeenCalledWith("our-story", "kuro-group", "vi");
    expect(okRes.init?.status).toBe(200);

    const metaVi = customPageMeta({
      data: okRes.data,
      params: { slug: "our-story" },
      location: {
        pathname: "/pages/our-story",
        search: "?lang=vi",
        hash: "",
        state: null,
        key: "",
      },
      matches: [],
    } as never);
    expect(metaVi).toContainEqual({ title: "Câu chuyện SEO — Kuro Group" });

    mockGetCustomPage.mockRejectedValueOnce(new ApiError("Not found", 404));
    const missingRes = await customPageLoader({
      request: req,
      params: { slug: "draft-page" },
      context: {},
      url: new URL(req.url),
      pattern: "/pages/:slug",
    });
    expect(missingRes.init?.status).toBe(404);
    expect(buildCustomPageSeoMeta(null)).toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    });

    const sitemapData: SitemapData = {
      company_slug: "kuro-group",
      brand_name: "Kuro Group",
      updated_at: "2026-12-30T00:00:00Z",
      product_skus: [],
      blog_slugs: [],
      custom_page_slugs: [{ slug: "our-story", updated_at: "2026-12-30T10:00:00Z" }],
    };
    const xml = buildSitemapXml("https://kuro-group.localhost", sitemapData);
    expect(xml).toContain("<loc>https://kuro-group.localhost/pages/our-story</loc>");
    expect(xml).toContain("<lastmod>2026-12-30T10:00:00Z</lastmod>");
  });

  it("enforces RESERVED_PAGE_SLUGS parity, -page suffixing, inline validation, and blocks saving reserved slugs", async () => {
    expect(isReservedPageSlug("admin")).toBe(true);
    expect(isReservedPageSlug("catalog")).toBe(true);
    expect(isReservedPageSlug("about-us")).toBe(false);

    expect(ensureUniqueSlug("admin", [])).toBe("admin-page");
    expect(ensureUniqueSlug("catalog", [])).toBe("catalog-page");
    expect(
      CustomPageSchema.safeParse({
        id: "p1",
        slug: "admin",
        title: "Admin",
        published: true,
        sections: [],
      }).success
    ).toBe(false);

    render(
      <MemoryRouter>
        <LocaleProvider>
          <LayoutBuilderView />
        </LocaleProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /New Custom Page/i }));
    const slugInput = screen.getByLabelText("URL Slug");
    fireEvent.change(slugInput, { target: { value: "admin" } });

    expect(
      screen.getByText("This slug is reserved by the platform. Choose another slug.")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save Configuration" }));
    expect(mockUpdateLayout).not.toHaveBeenCalled();
  });

  it("validates built-in paths (/admin, /products/SKU-1), flags draft custom pages and unsafe protocols", () => {
    const pages = [
      { ...SAMPLE_CUSTOM_PAGE_RESPONSE.page, slug: "published-page", published: true },
      { ...SAMPLE_CUSTOM_PAGE_RESPONSE.page, id: "p-draft", slug: "draft-page", published: false },
    ];

    expect(isKnownStorefrontPath("/admin", pages)).toBe(true);
    expect(isKnownStorefrontPath("/products/SKU-1", pages)).toBe(true);
    expect(isKnownStorefrontPath("/blog/autumn-launch", pages)).toBe(true);
    expect(isKnownStorefrontPath("/pages/published-page", pages)).toBe(true);

    expect(isKnownStorefrontPath("/pages/draft-page", pages)).toBe(false);
    expect(inspectNavTarget("/pages/draft-page", pages)).toBe("draft_page");

    expect(isKnownStorefrontPath("javascript:alert(1)", pages)).toBe(false);
    expect(inspectNavTarget("javascript:alert(1)", pages)).toBe("unsafe_url");
    expect(inspectNavTarget("data:text/html,hi", pages)).toBe("unsafe_url");

    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        ui_config: {
          ...BASE_DASHBOARD.ui_config,
          header_menu: [
            { label: "Draft", href: "/pages/draft-page" },
            { label: "Bad", href: "javascript:alert(1)" },
          ],
          custom_pages: pages,
        },
      },
      reloadDashboard: mockReloadDashboard,
    });

    render(
      <MemoryRouter>
        <LocaleProvider>
          <LayoutBuilderView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId("nav-draft-warning")).toHaveTextContent(/Unpublished draft/i);
    expect(screen.getByTestId("nav-unsafe-warning")).toHaveTextContent(/Unsafe URL protocol/i);
    expect(screen.getAllByRole("option", { name: /\(Draft\)/i }).length).toBeGreaterThan(0);
  });

  it("buildCustomPageSeoMeta in VI prefers title_vi over English seo_title and uses localized brand_name", () => {
    const detail: PublicCustomPage = {
      ...SAMPLE_CUSTOM_PAGE_RESPONSE,
      ui_config: {
        ...SAMPLE_CUSTOM_PAGE_RESPONSE.ui_config,
        translations: { vi: { brand_name: "Tập đoàn Kuro" } },
      },
      page: {
        ...SAMPLE_CUSTOM_PAGE_RESPONSE.page,
        seo_title: "English SEO Title",
        seo_title_vi: "",
        title_vi: "Tiêu đề Tiếng Việt",
        seo_description: "English SEO Description",
        seo_description_vi: "",
        subtitle_vi: "Phụ đề Tiếng Việt",
      },
    };

    const metaVi = buildCustomPageSeoMeta(detail, "vi");
    expect(metaVi).toContainEqual({ title: "Tiêu đề Tiếng Việt — Tập đoàn Kuro" });
    expect(metaVi).toContainEqual({ name: "description", content: "Phụ đề Tiếng Việt" });
  });
});
