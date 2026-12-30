import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { BlogPost, PortalBundle, Product } from "~/core/schemas";
import { StorefrontView } from "~/domains/storefront/StorefrontView";

const mockGetBundle = vi.fn();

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
    getBundle: (...args: unknown[]) => mockGetBundle(...args),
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
    const isBranchA = num % 3 === 1;
    const isBranchB = num % 3 === 2;
    return {
      id: `prod-${num}`,
      branch_id: isBranchA ? "branch-a" : isBranchB ? "branch-b" : null,
      branch_name: isBranchA ? "Saigon HQ" : isBranchB ? "Hanoi Studio" : null,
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

function makeBundle(productCount = 15, blogCount = 8): PortalBundle {
  return {
    company: {
      id: "comp-1",
      slug: "kuro-group",
      name: "Kuro Commerce Group",
      industry: "fashion",
      schema_name: "company_kuro_group",
      plan_code: "enterprise",
      enabled_modules: ["commerce", "blog"],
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
      accent_color: "#C2410C",
      surface_theme: "warm",
      seo_title: "Kuro",
      seo_description: "Desc",
      seo_keywords: "kuro",
      header_menu: [{ label: "Catalog", href: "#catalog" }],
      homepage_blocks: [],
      sidebar_items: [],
      show_storefront_sidebar: true,
      storefront_sidebar: [],
      home_featured_limit: 4,
      home_blog_limit: 3,
      home_lookup_limit: 3,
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
    lookup_records: [],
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

describe("StorefrontView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("paginates catalog (12/page) and blog posts (6/page) and supports live search + branch filtering", async () => {
    const bundle = makeBundle(15, 8);
    mockGetBundle.mockResolvedValue(bundle);
    renderStorefront(bundle);

    // Catalog page 1 shows items 1..12, not 13
    expect(screen.getByText("Kuro Item 1")).toBeInTheDocument();
    expect(screen.getByText("Kuro Item 12")).toBeInTheDocument();
    expect(screen.queryByText("Kuro Item 13")).not.toBeInTheDocument();
    expect(screen.getByTestId("catalog-count")).toHaveTextContent("15");

    // Advance catalog to page 2
    const catalogPagination = screen.getByTestId("catalog-pagination");
    fireEvent.click(within(catalogPagination).getByRole("button", { name: "Next" }));
    expect(screen.getByText("Kuro Item 13")).toBeInTheDocument();
    expect(screen.queryByText("Kuro Item 1")).not.toBeInTheDocument();

    // Search resets to page 1 and filters by SKU
    const searchInput = screen.getByRole("searchbox");
    fireEvent.change(searchInput, { target: { value: "KURO-002" } });
    expect(screen.getByText("Kuro Item 2")).toBeInTheDocument();
    expect(screen.queryByText("Kuro Item 13")).not.toBeInTheDocument();
    expect(screen.getByTestId("catalog-count")).toHaveTextContent("1");

    // Clear search and select Branch A -> keeps Branch A (5 items) + company-wide null (5 items) = 10 items
    fireEvent.change(searchInput, { target: { value: "" } });
    const branchSelect = screen.getByRole("combobox", { name: "All Branches" });
    fireEvent.change(branchSelect, { target: { value: "branch-a" } });

    await waitFor(() => {
      expect(screen.getByTestId("catalog-count")).toHaveTextContent("10");
    });
    expect(screen.getByText("Kuro Item 1")).toBeInTheDocument();
    expect(screen.getByText("Kuro Item 3")).toBeInTheDocument();
    expect(screen.queryByText("Kuro Item 2")).not.toBeInTheDocument();

    // Blog page 1 shows posts 1..6, page 2 shows 7..8
    expect(screen.getByText("Editorial Article 1")).toBeInTheDocument();
    expect(screen.getByText("Editorial Article 6")).toBeInTheDocument();
    expect(screen.queryByText("Editorial Article 7")).not.toBeInTheDocument();

    const blogPagination = screen.getByTestId("blog-pagination");
    fireEvent.click(within(blogPagination).getByRole("button", { name: "Next" }));
    expect(screen.getByText("Editorial Article 7")).toBeInTheDocument();
    expect(screen.queryByText("Editorial Article 1")).not.toBeInTheDocument();
  });

  it("reads pending cart item from sessionStorage on mount, opens cart drawer, and has empty buyer inputs", async () => {
    const bundle = makeBundle(3, 0);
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
    const bundle = makeBundle(2, 1);
    bundle.ui_config.header_menu = [
      { label: "Catalog", href: "#catalog" },
      { label: "Malicious JS", href: "javascript:alert(1)" },
      { label: "Malicious Data", href: "data:text/html,<script>alert(1)</script>" },
      { label: "Evil Proto", href: "//evil.example.com" },
    ];

    renderStorefront(bundle);

    expect(screen.getByRole("link", { name: "Catalog" })).toHaveAttribute("href", "#catalog");
    expect(screen.queryByRole("link", { name: "Malicious JS" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Malicious Data" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Evil Proto" })).not.toBeInTheDocument();

    const prodImg = screen.getByRole("img", { name: "Kuro Item 1" });
    expect(prodImg).toHaveAttribute("src", "/images/product-coat.svg");
    const blogImg = screen.getByRole("img", { name: "Editorial Article 1" });
    expect(blogImg).toHaveAttribute("src", "/images/blog-retail.svg");
  });
});
