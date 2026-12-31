import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { APP_ROUTES, CURATED_LOGOS, STORAGE_KEYS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { BlogPost, LookupPreview, PortalBundle, Product } from "~/core/schemas";
import { StorefrontView } from "~/domains/storefront/StorefrontView";

const mockPublicPortal = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    token: null,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock("~/core/api/domainApis", () => ({
  portalApi: {
    publicPortal: (...args: unknown[]) => mockPublicPortal(...args),
  },
  commerceApi: {
    createOrder: vi.fn(),
  },
  lookupApi: {
    createOrder: vi.fn(),
  },
  paymentsApi: {
    simulateWebhook: vi.fn(),
  },
}));

function makeProducts(count: number): Product[] {
  return Array.from({ length: count }, (_, idx) => {
    const num = idx + 1;
    return {
      id: `prod-${num}`,
      branch_id: num % 2 === 1 ? "branch-a" : "branch-b",
      branch_name: num % 2 === 1 ? "Saigon HQ" : "Hanoi Studio",
      category_id: "cat-1",
      category_name: "Apparel",
      category_slug: "apparel",
      sku: `KURO-${String(num).padStart(3, "0")}`,
      name: `Kuro Item ${num}`,
      description: `Description for item ${num}`,
      price_cents: 1000 + num * 100,
      currency: "USD",
      stock_qty: 10,
      image_url: "",
      translations: {},
      is_active: true,
      version_lock: 1,
    };
  });
}

function makeBlogPosts(count: number): BlogPost[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `post-${idx + 1}`,
    slug: `article-${idx + 1}`,
    title: `Editorial Article ${idx + 1}`,
    excerpt: `Excerpt for article ${idx + 1}`,
    content_md: "Body",
    seo_title: "",
    seo_description: "",
    author_name: "Editorial Team",
    is_published: true,
    translations: {},
    version_lock: 1,
    published_at: "2026-12-30T00:00:00Z",
  }));
}

function makeLookups(count: number): LookupPreview[] {
  return Array.from({ length: count }, (_, idx) => ({
    record_code: `CERT-00${idx + 1}`,
    category: "warranty",
    subject_name: `Certified Record ${idx + 1}`,
    status_badge: "verified",
    summary: `Summary ${idx + 1}`,
    description: "",
    query_fee_cents: 500,
    translations: {},
  }));
}

function makeBundle(productCount = 8, blogCount = 5, lookupCount = 4): PortalBundle {
  return {
    company: {
      id: "comp-1",
      slug: "kuro-group",
      name: "Kuro Commerce Group",
      industry: "fashion",
      schema_name: "company_kuro_group",
      plan_code: "enterprise",
      enabled_modules: ["commerce", "blog", "lookup"],
      version_lock: 1,
    },
    cloud_provider: "local",
    ui_config: {
      company_id: "comp-1",
      slug: "kuro-group",
      industry: "fashion",
      schema_name: "company_kuro_group",
      brand_name: "Kuro Commerce Group",
      tagline: "Enterprise Storefront",
      logo_url: CURATED_LOGOS.LOGO_KURO,
      accent_color: "#C2410C",
      surface_theme: "warm",
      seo_title: "Kuro",
      seo_description: "Desc",
      seo_keywords: "kuro",
      header_menu: [
        { label: "Catalog", href: APP_ROUTES.PUBLIC_CATALOG },
        { label: "Anchor", href: "#catalog" },
      ],
      homepage_blocks: [],
      sidebar_items: [],
      show_storefront_sidebar: true,
      storefront_sidebar: [],
      custom_pages: [],
      home_featured_limit: 4,
      home_blog_limit: 3,
      home_lookup_limit: 2,
      dashboard_panels: [],
      translations: {},
      version_lock: 1,
      updated_at: "2026-12-30T00:00:00Z",
    },
    branches: [
      {
        id: "branch-a",
        code: "SG",
        name: "Saigon HQ",
        city: "HCMC",
        address: "District 1",
        manager_name: "Manager A",
        description: "",
        translations: {},
        is_headquarters: true,
        is_active: true,
        version_lock: 1,
        created_at: "2026-12-30T00:00:00Z",
      },
      {
        id: "branch-b",
        code: "HN",
        name: "Hanoi Studio",
        city: "Hanoi",
        address: "Hoan Kiem",
        manager_name: "Manager B",
        description: "",
        translations: {},
        is_headquarters: false,
        is_active: true,
        version_lock: 1,
        created_at: "2026-12-30T00:00:00Z",
      },
    ],
    categories: [
      {
        id: "cat-1",
        name: "Apparel",
        slug: "apparel",
        description: "Clothing",
        icon: "shirt",
        sort_order: 1,
        is_visible: true,
        translations: {},
        version_lock: 1,
      },
    ],
    products: makeProducts(productCount),
    blog_posts: makeBlogPosts(blogCount),
    lookup_records: makeLookups(lookupCount),
    total_products: 24,
    total_blog_posts: 11,
    total_lookup_records: 9,
  };
}

function renderStorefront(bundle: PortalBundle, initialEntry = "/") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocaleProvider>
        <StorefrontView initialBundle={bundle} />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("StorefrontView (Curated Tenant Homepage & TenantPublicShell)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("renders curated showcase slices, View All links, custom logo, end-user sidebar, and NO Switch Company button", () => {
    const bundle = makeBundle(8, 5, 4);
    renderStorefront(bundle);

    // Custom company logo rendered & no Switch Company link anywhere
    const logo = screen.getByTestId("tenant-brand-logo");
    expect(logo).toHaveAttribute("src", CURATED_LOGOS.LOGO_KURO);
    expect(screen.queryByRole("link", { name: /Switch Company/i })).not.toBeInTheDocument();

    // End-user sidebar displays navigation, categories quick filter, branches, and Portals & Workspace
    const sidebar = screen.getByTestId("storefront-sidebar");
    expect(sidebar).toHaveTextContent("Overview");
    expect(sidebar).toHaveTextContent("All Products");
    expect(sidebar).toHaveTextContent("Paid Lookup");
    expect(sidebar).toHaveTextContent("Journal & Blog");
    expect(sidebar).toHaveTextContent("Apparel");
    expect(sidebar).toHaveTextContent("Saigon HQ");
    expect(sidebar).toHaveTextContent("Hanoi Studio");
    expect(sidebar).toHaveTextContent("Portals & Workspace");
    expect(sidebar).toHaveTextContent("Customer Portal");
    expect(sidebar).toHaveTextContent("Modular Workspace");

    // Top storefront <header> must NOT contain Customer Portal or Modular Workspace buttons
    const header = screen.getByRole("banner");
    expect(header).not.toHaveTextContent("Customer Portal");
    expect(header).not.toHaveTextContent("Modular Workspace");
    expect(header).not.toHaveTextContent("Cổng Khách hàng");
    expect(header).not.toHaveTextContent("Không gian Quản trị");

    // Curated products slice (home_featured_limit = 4) + View All Products (24) link
    expect(screen.getByText("Kuro Item 1")).toBeInTheDocument();
    expect(screen.getByText("Kuro Item 4")).toBeInTheDocument();
    expect(screen.queryByText("Kuro Item 5")).not.toBeInTheDocument();
    expect(screen.getByTestId("catalog-count")).toHaveTextContent("24");
    const viewAllCatalog = screen.getByTestId("view-all-catalog-link");
    expect(viewAllCatalog).toHaveAttribute("href", APP_ROUTES.PUBLIC_CATALOG);
    expect(viewAllCatalog).toHaveTextContent("View All Products (24)");

    // Curated blog slice (home_blog_limit = 3) + View All Articles (11) link
    expect(screen.getByText("Editorial Article 1")).toBeInTheDocument();
    expect(screen.getByText("Editorial Article 3")).toBeInTheDocument();
    expect(screen.queryByText("Editorial Article 4")).not.toBeInTheDocument();
    const viewAllBlog = screen.getByTestId("view-all-blog-link");
    expect(viewAllBlog).toHaveAttribute("href", APP_ROUTES.PUBLIC_BLOG);
    expect(viewAllBlog).toHaveTextContent("View All Articles (11)");

    // Curated lookup slice (home_lookup_limit = 2) + View All Records (9) link
    expect(screen.getByText("Certified Record 1")).toBeInTheDocument();
    expect(screen.getByText("Certified Record 2")).toBeInTheDocument();
    expect(screen.queryByText("Certified Record 3")).not.toBeInTheDocument();
    const viewAllLookup = screen.getByTestId("view-all-lookup-link");
    expect(viewAllLookup).toHaveAttribute("href", APP_ROUTES.PUBLIC_LOOKUP);
    expect(viewAllLookup).toHaveTextContent("View All Records (9)");
  });

  it("reloads localized portal data from portalApi.publicPortal when toggling EN/VI", async () => {
    const enBundle = makeBundle(2, 1, 0);
    const viBundle: PortalBundle = {
      ...enBundle,
      ui_config: { ...enBundle.ui_config, brand_name: "Tập đoàn Kuro" },
      products: [{ ...enBundle.products[0], name: "Áo khoác Kuro" }],
    };
    mockPublicPortal.mockResolvedValueOnce(viBundle);

    renderStorefront(enBundle);
    expect(screen.getByText("Kuro Item 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Switch language" }));

    await waitFor(() => {
      expect(mockPublicPortal).toHaveBeenCalledWith("kuro-group", "vi");
    });
    expect(await screen.findByText("Áo khoác Kuro")).toBeInTheDocument();
    expect(screen.getByText("Tập đoàn Kuro")).toBeInTheDocument();
  });

  it("opens and closes the mobile end-user sidebar drawer cleanly", () => {
    const bundle = makeBundle(2, 1, 0);
    renderStorefront(bundle);

    expect(screen.queryByTestId("storefront-mobile-drawer")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("storefront-mobile-menu-btn"));
    expect(screen.getByTestId("storefront-mobile-drawer")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close navigation" }));
    expect(screen.queryByTestId("storefront-mobile-drawer")).not.toBeInTheDocument();
  });

  it("reads pending cart item from sessionStorage on mount, opens cart drawer, and has empty buyer inputs", async () => {
    const bundle = makeBundle(3, 0, 0);
    window.sessionStorage.setItem(
      STORAGE_KEYS.PENDING_CART_ITEM,
      JSON.stringify({
        product_id: "prod-1",
        sku: "KURO-001",
        name: "Kuro Item 1",
        price_cents: 1100,
      })
    );

    renderStorefront(bundle, "/?openCart=1");

    expect(
      await screen.findByRole("button", { name: "Proceed to Sandbox Checkout" })
    ).toBeVisible();
    expect(screen.getByRole("button", { name: /Cart \(1\)/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Full Name")).toHaveValue("");
    expect(screen.getByLabelText("Email Address")).toHaveValue("");
    expect(window.sessionStorage.getItem(STORAGE_KEYS.PENDING_CART_ITEM)).toBeNull();
  });

  it("renders curated SVG imagery for catalog & blog cards and strips unsafe header_menu hrefs", () => {
    const bundle = makeBundle(2, 1, 0);
    bundle.ui_config.logo_url = "javascript:alert(1)";
    bundle.ui_config.header_menu = [
      { label: "Catalog", href: "#catalog" },
      { label: "Malicious JS", href: "javascript:alert(1)" },
      { label: "Malicious Data", href: "data:text/html,<script>alert(1)</script>" },
      { label: "Evil Proto", href: "//evil.example.com" },
    ];

    renderStorefront(bundle);

    // Unsafe logo_url falls back to accent dot
    expect(screen.queryByTestId("tenant-brand-logo")).not.toBeInTheDocument();
    expect(screen.getByTestId("tenant-brand-dot")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Catalog" })).toHaveAttribute("href", "#catalog");
    expect(screen.queryByRole("link", { name: "Malicious JS" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Malicious Data" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Evil Proto" })).not.toBeInTheDocument();

    const prodImg = screen.getByRole("img", { name: "Kuro Item 1" });
    expect(prodImg).toHaveAttribute("src", "/images/product-coat.svg");
    const blogImg = screen.getByRole("img", { name: "Editorial Article 1" });
    expect(blogImg).toHaveAttribute("src", "/images/blog-retail.svg");
  });

  it("renders localized tagline and translates Browse Catalog, Featured Products, Add to Cart, and default sidebar items in VI while filtering dead /about links", async () => {
    const bundle = makeBundle(2, 1, 1);
    bundle.ui_config.tagline = "Tailored Minimalism";
    bundle.ui_config.translations = {
      en: { brand_name: "Kuro Commerce Group", tagline: "Tailored Minimalism" },
      vi: { brand_name: "Tập đoàn Kuro", tagline: "Phong cách Tối giản" },
    };
    bundle.ui_config.header_menu = [
      { label: "Catalog", href: APP_ROUTES.PUBLIC_CATALOG },
      { label: "About", href: "/about" },
    ];
    bundle.ui_config.storefront_sidebar = [
      { id: "home", label: "Overview", path: APP_ROUTES.HOME, enabled: true },
      { id: "catalog", label: "All Products", path: APP_ROUTES.PUBLIC_CATALOG, enabled: true },
      { id: "about", label: "About", path: "/about", enabled: true },
      {
        id: "custom",
        label: "VIP Club",
        label_vi: "Câu lạc bộ VIP",
        path: APP_ROUTES.MY_PORTAL,
        enabled: true,
      },
    ];
    bundle.ui_config.homepage_blocks = [
      {
        id: "hero",
        type: "hero",
        title: "Seasonal Drop",
        subtitle: "New arrivals",
        cta_label: "Browse Catalog",
        enabled: true,
      },
      {
        id: "featured",
        type: "featured_products",
        title: "Featured Products",
        subtitle: "",
        cta_label: "Add to Cart",
        enabled: true,
      },
    ];

    mockPublicPortal.mockResolvedValueOnce(bundle);
    renderStorefront(bundle);

    expect(screen.getByTestId("tenant-brand-tagline")).toHaveTextContent("Tailored Minimalism");
    expect(screen.queryByRole("link", { name: "About" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse Catalog" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Featured Products" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Switch language" }));

    await waitFor(() => {
      expect(mockPublicPortal).toHaveBeenCalledWith("kuro-group", "vi");
    });

    expect(screen.getByTestId("tenant-brand-tagline")).toHaveTextContent("Phong cách Tối giản");
    expect(screen.getByRole("link", { name: "Khám phá Danh mục" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sản phẩm Nổi bật" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Thêm vào Giỏ hàng" }).length).toBeGreaterThan(0);

    const sidebar = screen.getByTestId("storefront-sidebar");
    expect(sidebar).toHaveTextContent("Tổng quan");
    expect(sidebar).toHaveTextContent("Tất cả Sản phẩm");
    expect(sidebar).toHaveTextContent("Câu lạc bộ VIP");
    expect(sidebar).toHaveTextContent("Cổng & Quản trị");
    // /my-portal is already present via custom item ("Câu lạc bộ VIP"), so no duplicate portal link!
    expect(sidebar.querySelectorAll(`a[href="${APP_ROUTES.MY_PORTAL}"]`)).toHaveLength(1);
    expect(sidebar).toHaveTextContent("Không gian Quản trị");
    expect(sidebar).not.toHaveTextContent("About");

    const header = screen.getByRole("banner");
    expect(header).not.toHaveTextContent("Cổng Khách hàng");
    expect(header).not.toHaveTextContent("Không gian Quản trị");
  });
});
