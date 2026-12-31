import { fireEvent, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { APP_ROUTES, STORAGE_KEYS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { PublicBlogDetail, PublicProductDetail } from "~/core/schemas";
import { BlogDetailView } from "~/domains/storefront/BlogDetailView";
import { ProductDetailView } from "~/domains/storefront/ProductDetailView";

function makeDetail(imageUrl: string, stockQty = 10): PublicProductDetail {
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
    product: {
      id: "p-1",
      branch_id: "b-1",
      category_id: "cat-1",
      category_name: "Apparel",
      category_slug: "apparel",
      sku: "KURO-TEE-01",
      name: "Kuro Heavyweight Tee",
      description: "Organic cotton tee",
      price_cents: 4900,
      currency: "USD",
      stock_qty: stockQty,
      image_url: imageUrl,
      translations: {},
      is_active: true,
      version_lock: 1,
    },
    branch_stock: [
      { branch_id: "b-1", branch_name: "Saigon HQ", city: "HCMC", stock_qty: stockQty },
    ],
  };
}

function makeBlogDetail(): PublicBlogDetail {
  return {
    company: makeDetail("").company,
    ui_config: makeDetail("").ui_config,
    post: {
      id: "post-1",
      slug: "autumn-launch",
      title: "Autumn Collection Launch",
      excerpt: "Seasonal release summary.",
      content_md: "Full article body.",
      seo_title: "Autumn Collection Launch",
      seo_description: "Explore autumn collection.",
      author_name: "Kuro Editorial",
      is_published: true,
      translations: {},
      version_lock: 1,
      published_at: "2026-12-30T00:00:00Z",
    },
  };
}

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="navigated-location">{`${loc.pathname}${loc.search}`}</div>;
}

function renderProduct(detail: PublicProductDetail | null) {
  return render(
    <MemoryRouter initialEntries={["/products/KURO-TEE-01"]}>
      <LocaleProvider>
        <Routes>
          <Route path="/products/:sku" element={<ProductDetailView detail={detail} />} />
          <Route path={APP_ROUTES.HOME} element={<LocationProbe />} />
        </Routes>
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("ProductDetailView & BlogDetailView", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("renders product image when image_url starts with https:// or /images/", () => {
    renderProduct(makeDetail("https://cdn.example.com/kuro-tee.jpg"));
    const img = screen.getByRole("img", { name: "Kuro Heavyweight Tee" });
    expect(img).toHaveAttribute("src", "https://cdn.example.com/kuro-tee.jpg");
  });

  it("renders curated local /images/... product SVG paths safely", () => {
    renderProduct(makeDetail("/images/product-coat.svg"));
    const img = screen.getByRole("img", { name: "Kuro Heavyweight Tee" });
    expect(img).toHaveAttribute("src", "/images/product-coat.svg");
  });

  it("omits img element when image_url uses a non-http(s) scheme", () => {
    renderProduct(makeDetail("javascript:alert(1)"));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("stores pending cart item in sessionStorage and navigates to /?openCart=1 on Add to Cart", () => {
    const { container } = renderProduct(makeDetail("https://cdn.example.com/kuro-tee.jpg", 10));
    expect(container.querySelector('script[type="application/ld+json"]')).toBeNull();

    const addBtn = screen.getByRole("button", { name: /Add to Cart/i });
    expect(addBtn).toBeEnabled();
    fireEvent.click(addBtn);

    expect(
      JSON.parse(window.sessionStorage.getItem(STORAGE_KEYS.PENDING_CART_ITEM) || "{}")
    ).toEqual({
      product_id: "p-1",
      sku: "KURO-TEE-01",
      name: "Kuro Heavyweight Tee",
      price_cents: 4900,
    });
    expect(window.sessionStorage.getItem(STORAGE_KEYS.PENDING_CART_SKU)).toBe("KURO-TEE-01");
    expect(screen.getByTestId("navigated-location")).toHaveTextContent("/?openCart=1");
  });

  it("disables Add to Cart button when product is out of stock", () => {
    renderProduct(makeDetail("https://cdn.example.com/kuro-tee.jpg", 0));
    expect(screen.getByRole("button", { name: /Add to Cart/i })).toBeDisabled();
  });

  it("renders BlogDetailView without duplicate arrows or inline JSON-LD script", () => {
    const { container } = render(
      <MemoryRouter>
        <LocaleProvider>
          <BlogDetailView detail={makeBlogDetail()} />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(container.querySelector('script[type="application/ld+json"]')).toBeNull();
    const coverImg = screen.getByRole("img", { name: "Autumn Collection Launch" });
    expect(coverImg).toHaveAttribute("src", "/images/blog-retail.svg");
    const backLinks = screen.getAllByRole("link", { name: /Company Portal/i });
    expect(backLinks.length).toBeGreaterThan(0);
    for (const link of backLinks) {
      expect(link.textContent?.trim()).toBe("← Company Portal");
      expect(link.querySelector("svg")).toBeNull();
    }
    expect(screen.queryByRole("link", { name: /Switch Company/i })).not.toBeInTheDocument();
  });

  it("renders custom company logo and switches localized product/blog text cleanly on EN/VI toggle", () => {
    const prod = makeDetail("https://cdn.example.com/kuro-tee.jpg");
    prod.ui_config.logo_url = "/images/logo-kuro.svg";
    prod.product.translations = {
      vi: { name: "Áo thun Kuro Cao cấp", description: "Cotton hữu cơ dày dặn" },
    };

    renderProduct(prod);
    expect(screen.getByTestId("tenant-brand-logo")).toHaveAttribute("src", "/images/logo-kuro.svg");
    expect(screen.queryByRole("link", { name: /Switch Company/i })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Kuro Heavyweight Tee" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Switch language" }));
    expect(screen.getByRole("heading", { name: "Áo thun Kuro Cao cấp" })).toBeInTheDocument();
    expect(screen.getByText("Cotton hữu cơ dày dặn")).toBeInTheDocument();
  });

  it("hides internal schema_name, shows ThemeToggle + Cart button, and uses capitalized Stock header", () => {
    renderProduct(makeDetail("https://cdn.example.com/kuro-tee.jpg", 10));

    expect(screen.queryByText(/company_kuro_group/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("theme-toggle-btn")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cart" })).toHaveAttribute("href", "/?openCart=1");
    expect(screen.getByRole("columnheader", { name: "Stock" })).toBeInTheDocument();
  });
});
