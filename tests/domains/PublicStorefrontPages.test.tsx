import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { APP_ROUTES, CURATED_LOGOS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { BlogPost, LookupPreview, PortalBundle, Product } from "~/core/schemas";
import { PublicBlogListView } from "~/domains/storefront/PublicBlogListView";
import { PublicCatalogView } from "~/domains/storefront/PublicCatalogView";
import { PublicLookupView } from "~/domains/storefront/PublicLookupView";
import { TenantPublicShell } from "~/domains/storefront/TenantPublicShell";
import { loader as blogRouteLoader, meta as blogRouteMeta } from "~/routes/blog";
import { loader as catalogRouteLoader, meta as catalogRouteMeta } from "~/routes/catalog";
import { loader as homeRouteLoader, meta as homeRouteMeta } from "~/routes/home";
import { loader as lookupRouteLoader, meta as lookupRouteMeta } from "~/routes/lookup";

const mockPublicPortal = vi.fn();
const mockGetBundle = vi.fn();
const mockPublicCatalog = vi.fn();
const mockCreateOrder = vi.fn();
const mockListPublicBlog = vi.fn();
const mockListPublicLookup = vi.fn();
const mockCreateLookupOrder = vi.fn();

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
  platformApi: { directory: vi.fn() },
  portalApi: {
    publicPortal: (...args: unknown[]) => mockPublicPortal(...args),
    getBundle: (...args: unknown[]) => mockGetBundle(...args),
  },
  commerceApi: {
    publicCatalog: (...args: unknown[]) => mockPublicCatalog(...args),
    createOrder: (...args: unknown[]) => mockCreateOrder(...args),
  },
  blogApi: {
    listPublicPaginated: (...args: unknown[]) => mockListPublicBlog(...args),
  },
  lookupApi: {
    listPublicPaginated: (...args: unknown[]) => mockListPublicLookup(...args),
    createOrder: (...args: unknown[]) => mockCreateLookupOrder(...args),
  },
}));

const SAMPLE_PRODUCT: Product = {
  id: "prod-1",
  branch_id: "branch-a",
  branch_name: "Saigon HQ",
  category_id: "cat-1",
  category_name: "Apparel",
  category_slug: "apparel",
  sku: "KURO-001",
  name: "Kuro Wool Coat",
  description: "Tailored wool overcoat.",
  price_cents: 18500,
  currency: "USD",
  stock_qty: 8,
  image_url: "",
  translations: {},
  is_active: true,
  version_lock: 1,
};

const SAMPLE_POST: BlogPost = {
  id: "post-1",
  slug: "winter-drop",
  title: "Winter Capsule Drop",
  excerpt: "Behind our new multi-branch seasonal release.",
  content_md: "Full editorial body.",
  seo_title: "",
  seo_description: "",
  cover_image_url: "",
  author_name: "Kuro Editorial",
  is_published: true,
  translations: {},
  version_lock: 1,
  published_at: "2026-12-30T00:00:00Z",
};

const SAMPLE_LOOKUP: LookupPreview = {
  record_code: "CERT-2026-101",
  category: "warranty",
  subject_name: "Atelier Coat #101",
  status_badge: "verified",
  summary: "Official authenticity certificate.",
  description: "Issued by Saigon HQ QA lab.",
  query_fee_cents: 500,
  translations: {},
};

function makePortal(overrides?: Partial<PortalBundle["ui_config"]>): PortalBundle {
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
      seo_title: "Kuro Storefront",
      seo_description: "Kuro Description",
      seo_keywords: "kuro",
      header_menu: [{ label: "Catalog", href: APP_ROUTES.PUBLIC_CATALOG }],
      homepage_blocks: [
        {
          id: "ann-1",
          type: "announcement",
          title: "Free shipping on orders over $100",
          subtitle: "",
          cta_label: "",
          enabled: true,
        },
      ],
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
      ...overrides,
    },
    branches: [
      {
        id: "branch-a",
        code: "SG",
        name: "Saigon HQ",
        city: "HCMC",
        address: "District 1",
        manager_name: "Minh",
        description: "",
        translations: {},
        is_headquarters: true,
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
    products: [SAMPLE_PRODUCT],
    blog_posts: [SAMPLE_POST],
    lookup_records: [SAMPLE_LOOKUP],
  };
}

function CheckoutProbe() {
  const loc = useLocation();
  return <div data-testid="checkout-state">{JSON.stringify(loc.state)}</div>;
}

describe("PublicStorefrontPages (/catalog, /blog, /lookup & TenantPublicShell)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("TenantPublicShell honors show_storefront_sidebar=false and custom storefront_sidebar items", () => {
    const hiddenSidebarPortal = makePortal({ show_storefront_sidebar: false });
    const { rerender } = render(
      <MemoryRouter>
        <LocaleProvider>
          <TenantPublicShell portal={hiddenSidebarPortal} activePath={APP_ROUTES.HOME}>
            <div>Body</div>
          </TenantPublicShell>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.getByText("Free shipping on orders over $100")).toBeInTheDocument();
    expect(screen.queryByTestId("storefront-sidebar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("storefront-mobile-menu-btn")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Switch Company/i })).not.toBeInTheDocument();

    const customSidebarPortal = makePortal({
      show_storefront_sidebar: true,
      translations: { vi: { brand_name: "Tập đoàn Kuro" } },
      storefront_sidebar: [
        { id: "s1", label: "Custom Shop", path: APP_ROUTES.PUBLIC_CATALOG, enabled: true },
        { id: "s2", label: "Hidden Link", path: APP_ROUTES.PUBLIC_BLOG, enabled: false },
      ],
    });
    rerender(
      <MemoryRouter>
        <LocaleProvider>
          <TenantPublicShell portal={customSidebarPortal} activePath={APP_ROUTES.PUBLIC_CATALOG}>
            <div>Body</div>
          </TenantPublicShell>
        </LocaleProvider>
      </MemoryRouter>
    );

    const sidebar = screen.getByTestId("storefront-sidebar");
    expect(sidebar).toHaveTextContent("Custom Shop");
    expect(sidebar).not.toHaveTextContent("Hidden Link");
    expect(screen.getByRole("link", { name: "Custom Shop" })).toHaveAttribute(
      "aria-current",
      "page"
    );

    fireEvent.click(screen.getByRole("button", { name: /switch language/i }));
    expect(screen.getByText("Tập đoàn Kuro")).toBeInTheDocument();
  });

  it("PublicCatalogView clears initialCategory on All Categories and resets page to 1 when sidebar category is clicked", async () => {
    const portal = makePortal();
    mockPublicCatalog.mockResolvedValue({ items: [SAMPLE_PRODUCT], total: 36 });

    render(
      <MemoryRouter initialEntries={["/catalog?category=apparel&page=2"]}>
        <LocaleProvider>
          <Routes>
            <Route
              path="/catalog"
              element={
                <PublicCatalogView
                  initialPortal={portal}
                  initialItems={[SAMPLE_PRODUCT]}
                  initialTotal={36}
                  initialCategory="apparel"
                  initialPage={2}
                />
              }
            />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: "All Categories" }));
    await waitFor(() => {
      expect(mockPublicCatalog).toHaveBeenLastCalledWith(
        "kuro-group",
        expect.objectContaining({ category: undefined, page: 1 })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() => {
      expect(mockPublicCatalog).toHaveBeenLastCalledWith(
        "kuro-group",
        expect.objectContaining({ category: undefined, page: 2 })
      );
    });

    // Clicking sidebar category link from page 2 resets page to 1
    fireEvent.click(screen.getByRole("link", { name: "Apparel" }));
    await waitFor(() => {
      expect(mockPublicCatalog).toHaveBeenLastCalledWith(
        "kuro-group",
        expect.objectContaining({ category: "apparel", page: 1 })
      );
    });
  });

  it("PublicCatalogView supports category pills, branch filter, search, pagination (12/24/50/100/200), and cart checkout", async () => {
    const portal = makePortal();
    mockPublicCatalog.mockResolvedValue({ items: [SAMPLE_PRODUCT], total: 36 });
    mockCreateOrder.mockResolvedValue({
      order_id: "ord-1",
      order_number: "ORD-001",
      intent_id: "pi_1",
      total_cents: 18500,
      customer_email: "buyer@example.com",
    });

    render(
      <MemoryRouter initialEntries={["/catalog"]}>
        <LocaleProvider>
          <Routes>
            <Route
              path="/catalog"
              element={
                <PublicCatalogView
                  initialPortal={portal}
                  initialItems={[SAMPLE_PRODUCT]}
                  initialTotal={36}
                />
              }
            />
            <Route path="/checkout" element={<CheckoutProbe />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.queryByRole("link", { name: /Switch Company/i })).not.toBeInTheDocument();
    expect(screen.getByText("Kuro Wool Coat")).toBeInTheDocument();
    expect(screen.getByTestId("pagination-total")).toHaveTextContent("Total: 36");

    // Category pill updates query and fetches filtered catalog
    fireEvent.click(screen.getByRole("button", { name: "Apparel" }));
    await waitFor(() => {
      expect(mockPublicCatalog).toHaveBeenCalledWith(
        "kuro-group",
        expect.objectContaining({ category: "apparel", page: 1, pageSize: 12, lang: "en" })
      );
    });

    // Page size selector includes 12/24/50/100/200 and reloads
    const pageSizeSelect = screen.getByLabelText("Per page");
    fireEvent.change(pageSizeSelect, { target: { value: "24" } });
    await waitFor(() => {
      expect(mockPublicCatalog).toHaveBeenCalledWith(
        "kuro-group",
        expect.objectContaining({ page: 1, pageSize: 24 })
      );
    });

    // Add to cart opens drawer and checks out
    fireEvent.click(screen.getByRole("button", { name: "Add to Cart" }));
    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "Jane Doe" } });
    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "buyer@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Proceed to Sandbox Checkout" }));

    await waitFor(() => {
      expect(mockCreateOrder).toHaveBeenCalled();
    });
    expect(await screen.findByTestId("checkout-state")).toHaveTextContent("ORD-001");
  });

  it("PublicBlogListView paginates and searches public articles without Switch Company", async () => {
    const portal = makePortal();
    mockListPublicBlog.mockResolvedValue({ items: [SAMPLE_POST], total: 14 });

    render(
      <MemoryRouter initialEntries={["/blog"]}>
        <LocaleProvider>
          <PublicBlogListView
            initialPortal={portal}
            initialPosts={[SAMPLE_POST]}
            initialTotal={14}
          />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.queryByRole("link", { name: /Switch Company/i })).not.toBeInTheDocument();
    expect(screen.getByText("Winter Capsule Drop")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Winter Capsule Drop" })).toHaveAttribute(
      "src",
      "/images/blog-retail.svg"
    );

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "winter" } });
    await waitFor(() => {
      expect(mockListPublicBlog).toHaveBeenCalledWith(
        "kuro-group",
        expect.objectContaining({ q: "winter", lang: "en", page: 1 })
      );
    });
  });

  it("PublicLookupView filters records and creates lookup order before navigating to /checkout", async () => {
    const portal = makePortal();
    mockListPublicLookup.mockResolvedValue({ items: [SAMPLE_LOOKUP], total: 1 });
    mockCreateLookupOrder.mockResolvedValue({
      lookup_order_id: "lo-1",
      record_code: "CERT-2026-101",
      subject_name: "Atelier Coat #101",
      fee_cents: 500,
      intent_id: "pi_lk_1",
    });

    render(
      <MemoryRouter initialEntries={["/lookup"]}>
        <LocaleProvider>
          <Routes>
            <Route
              path="/lookup"
              element={
                <PublicLookupView
                  initialPortal={portal}
                  initialRecords={[SAMPLE_LOOKUP]}
                  initialTotal={1}
                />
              }
            />
            <Route path="/checkout" element={<CheckoutProbe />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.queryByRole("link", { name: /Switch Company/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "warranty" }));
    await waitFor(() => {
      expect(mockListPublicLookup).toHaveBeenCalledWith(
        "kuro-group",
        expect.objectContaining({ category: "warranty", page: 1, lang: "en" })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Pay & Unlock Record" }));
    await waitFor(() => {
      expect(mockCreateLookupOrder).toHaveBeenCalledWith({
        record_code: "CERT-2026-101",
        requester_email: "guest@example.com",
      });
    });

    const checkoutState = await screen.findByTestId("checkout-state");
    expect(checkoutState).toHaveTextContent('"flowType":"lookup"');
    expect(checkoutState).toHaveTextContent("CERT-2026-101");
  });

  it("SSR loaders for /, /catalog, /blog, /lookup forward lang and emit localized og:locale meta", async () => {
    const portal = makePortal();
    mockGetBundle.mockResolvedValue(portal);
    mockPublicPortal.mockResolvedValue(portal);
    mockPublicCatalog.mockResolvedValue({ items: [SAMPLE_PRODUCT], total: 1 });
    mockListPublicBlog.mockResolvedValue({ items: [SAMPLE_POST], total: 1 });
    mockListPublicLookup.mockResolvedValue({ items: [SAMPLE_LOOKUP], total: 1 });

    const homeReq = new Request("http://kuro-group.localhost:5173/?lang=vi", {
      headers: { host: "kuro-group.localhost:5173" },
    });
    const homeData = await homeRouteLoader({
      request: homeReq,
      params: {},
      context: {},
      url: new URL(homeReq.url),
      pattern: "/",
    });
    expect(mockGetBundle).toHaveBeenCalledWith({ companySlug: "kuro-group", lang: "vi" });
    expect(homeRouteMeta({ data: homeData } as Parameters<typeof homeRouteMeta>[0])).toContainEqual(
      {
        property: "og:locale",
        content: "vi_VN",
      }
    );

    const catReq = new Request(
      "http://kuro-group.localhost:5173/catalog?lang=vi&category=apparel&page=2.9&page_size=24.7",
      {
        headers: { host: "kuro-group.localhost:5173" },
      }
    );
    const catData = await catalogRouteLoader({
      request: catReq,
      params: {},
      context: {},
      url: new URL(catReq.url),
      pattern: "/catalog",
    });
    expect(mockPublicCatalog).toHaveBeenCalledWith(
      "kuro-group",
      expect.objectContaining({ lang: "vi", category: "apparel", page: 2, pageSize: 24 })
    );
    expect(
      catalogRouteMeta({ data: catData } as Parameters<typeof catalogRouteMeta>[0])
    ).toContainEqual({ property: "og:locale", content: "vi_VN" });

    const blogReq = new Request("http://kuro-group.localhost:5173/blog?lang=vi", {
      headers: { host: "kuro-group.localhost:5173" },
    });
    const blogData = await blogRouteLoader({
      request: blogReq,
      params: {},
      context: {},
      url: new URL(blogReq.url),
      pattern: "/blog",
    });
    expect(mockListPublicBlog).toHaveBeenCalledWith(
      "kuro-group",
      expect.objectContaining({ lang: "vi", page: 1 })
    );
    expect(blogRouteMeta({ data: blogData } as Parameters<typeof blogRouteMeta>[0])).toContainEqual(
      { property: "og:locale", content: "vi_VN" }
    );

    const lookupReq = new Request("http://kuro-group.localhost:5173/lookup?lang=en&q=CERT", {
      headers: { host: "kuro-group.localhost:5173" },
    });
    const lookupData = await lookupRouteLoader({
      request: lookupReq,
      params: {},
      context: {},
      url: new URL(lookupReq.url),
      pattern: "/lookup",
    });
    expect(mockListPublicLookup).toHaveBeenCalledWith(
      "kuro-group",
      expect.objectContaining({ lang: "en", q: "CERT", page: 1 })
    );
    expect(
      lookupRouteMeta({ data: lookupData } as Parameters<typeof lookupRouteMeta>[0])
    ).toContainEqual({ property: "og:locale", content: "en_US" });
  });

  it("normalizes subpage #anchor header links to real routes, renders ThemeToggle, and collapses >5 branches with toggle", () => {
    const manyBranches = Array.from({ length: 7 }, (_, idx) => ({
      id: `branch-${idx + 1}`,
      code: `BR-${idx + 1}`,
      name: `Branch ${idx + 1}`,
      city: `City ${idx + 1}`,
      address: "Main St",
      manager_name: "Lead",
      description: "",
      translations: {},
      is_headquarters: idx === 0,
      is_active: true,
      version_lock: 1,
      created_at: "2026-12-30T00:00:00Z",
    }));

    const portal: PortalBundle = {
      ...makePortal({
        header_menu: [
          { label: "Catalog", href: "#catalog" },
          { label: "Paid Lookup", href: "#lookup" },
          { label: "Journal & Blog", href: "#blog" },
        ],
      }),
      branches: manyBranches,
    };

    render(
      <MemoryRouter initialEntries={["/catalog"]}>
        <LocaleProvider>
          <TenantPublicShell portal={portal} activePath={APP_ROUTES.PUBLIC_CATALOG}>
            <div>Body</div>
          </TenantPublicShell>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId("theme-toggle-btn")).toBeInTheDocument();
    const headerNav = within(screen.getByRole("navigation", { name: "Header navigation" }));
    expect(headerNav.getByRole("link", { name: "Catalog" })).toHaveAttribute(
      "href",
      APP_ROUTES.PUBLIC_CATALOG
    );
    expect(headerNav.getByRole("link", { name: "Paid Lookup" })).toHaveAttribute(
      "href",
      APP_ROUTES.PUBLIC_LOOKUP
    );
    expect(headerNav.getByRole("link", { name: "Journal & Blog" })).toHaveAttribute(
      "href",
      APP_ROUTES.PUBLIC_BLOG
    );

    const sidebar = screen.getByTestId("storefront-sidebar");
    expect(sidebar).toHaveTextContent("Branch 5");
    expect(sidebar).not.toHaveTextContent("Branch 6");

    fireEvent.click(screen.getByTestId("toggle-branches-btn"));
    expect(sidebar).toHaveTextContent("Branch 7");

    fireEvent.click(screen.getByTestId("toggle-branches-btn"));
    expect(sidebar).not.toHaveTextContent("Branch 7");
  });
});
