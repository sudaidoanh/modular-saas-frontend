import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { PublicProductDetail } from "~/core/schemas";
import { ProductDetailView } from "~/domains/storefront/ProductDetailView";

function makeDetail(imageUrl: string): PublicProductDetail {
  return {
    company: {
      id: "comp-1",
      slug: "kuro-group",
      name: "Kuro Commerce Group",
      industry: "fashion",
      schema_name: "company_kuro_group",
      plan_code: "enterprise",
      enabled_modules: ["commerce", "blog"],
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
      dashboard_panels: [],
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
      stock_qty: 10,
      image_url: imageUrl,
      is_active: true,
    },
    branch_stock: [{ branch_id: "b-1", branch_name: "Saigon HQ", city: "HCMC", stock_qty: 10 }],
  };
}

function renderProduct(detail: PublicProductDetail | null) {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <ProductDetailView detail={detail} />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("ProductDetailView", () => {
  it("renders product image when image_url starts with https:// or http://", () => {
    renderProduct(makeDetail("https://cdn.example.com/kuro-tee.jpg"));
    const img = screen.getByRole("img", { name: "Kuro Heavyweight Tee" });
    expect(img).toHaveAttribute("src", "https://cdn.example.com/kuro-tee.jpg");
  });

  it("omits img element when image_url uses a non-http(s) scheme", () => {
    renderProduct(makeDetail("javascript:alert(1)"));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
