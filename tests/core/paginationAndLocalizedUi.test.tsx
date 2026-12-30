import { useState } from "react";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import {
  accountingApi,
  blogApi,
  branchesApi,
  commerceApi,
  hrmApi,
  inventoryApi,
  jobsApi,
  lookupApi,
  portalApi,
  teamApi,
} from "~/core/api/domainApis";
import {
  API_ENDPOINTS,
  CURATED_LOGOS,
  LOCALE_COOKIE_NAME,
  PAGINATION_LIMITS,
  STORAGE_KEYS,
} from "~/core/constants";
import { LocaleProvider, useLocale } from "~/core/i18n/LocaleContext";
import {
  BranchSchema,
  LookupRecordSchema,
  ProductSchema,
  PublicPortalSchema,
  TranslationsMapSchema,
  WorkspaceUiConfigSchema,
} from "~/core/schemas";
import { isSafeAssetUrl, readLocaleFromRequest, resolveAssetUrl } from "~/core/tenant/tenantHost";
import { LocalizedFieldsInput } from "~/core/ui/LocalizedFieldsInput";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { TranslationsPreviewCard } from "~/core/ui/TranslationsPreviewCard";

function mockJsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...extraHeaders },
  });
}

function renderWithLocale(ui: React.ReactNode, initialLocale?: "en" | "vi") {
  return render(<LocaleProvider initialLocale={initialLocale}>{ui}</LocaleProvider>);
}

describe("PaginationBar", () => {
  it("caps totalPages at maxPage (default 200), handles prev/next, and fires onPageSizeChange", () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    renderWithLocale(
      <PaginationBar
        page={2}
        pageSize={20}
        total={99999}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );

    expect(screen.getByTestId("pagination-total")).toHaveTextContent("Total: 99999");
    expect(screen.getByTestId("pagination-page-indicator")).toHaveTextContent(
      `Page 2 / ${PAGINATION_LIMITS.MAX_PAGE}`
    );

    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    const select = screen.getByLabelText("Per page");
    fireEvent.change(select, { target: { value: "50" } });
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
  });

  it("disables Previous on page 1, Next on last page, and localizes in Vietnamese", () => {
    const onPageChange = vi.fn();
    const { rerender } = renderWithLocale(
      <PaginationBar page={1} pageSize={20} total={15} onPageChange={onPageChange} />,
      "vi"
    );

    expect(screen.getByTestId("pagination-total")).toHaveTextContent("Tổng cộng: 15");
    expect(screen.getByTestId("pagination-page-indicator")).toHaveTextContent("Trang 1 / 1");
    expect(screen.getByRole("button", { name: "Trang trước" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Trang sau" })).toBeDisabled();
    expect(screen.queryByLabelText("Mỗi trang")).not.toBeInTheDocument();

    rerender(
      <LocaleProvider initialLocale="en">
        <PaginationBar
          page={200}
          pageSize={10}
          total={5000}
          maxPage={200}
          onPageChange={onPageChange}
        />
      </LocaleProvider>
    );
    expect(screen.getByTestId("pagination-page-indicator")).toHaveTextContent("Page 200 / 200");
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
  });
});

describe("LocalizedFieldsInput", () => {
  function ControlledHarness() {
    const [translations, setTranslations] = useState<Record<string, Record<string, string>>>({
      en: { name: "Wool Coat", description: "Tailored outerwear" },
      vi: {},
    });

    return (
      <div>
        <LocalizedFieldsInput
          title="Product Translations"
          fields={[
            { key: "name", label: "Display Name", placeholder: "Name..." },
            { key: "description", label: "Description", multiline: true, placeholder: "Desc..." },
          ]}
          value={translations}
          onChange={setTranslations}
        />
        <output data-testid="serialized">{JSON.stringify(translations)}</output>
      </div>
    );
  }

  it("switches between EN and VI tabs, shows content indicator dots, and updates active locale", () => {
    renderWithLocale(<ControlledHarness />);

    expect(screen.getByTestId("localized-tab-en")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("localized-dot-en")).toBeInTheDocument();
    expect(screen.queryByTestId("localized-dot-vi")).not.toBeInTheDocument();

    const enName = screen.getByLabelText(/Display Name/i) as HTMLInputElement;
    expect(enName.value).toBe("Wool Coat");
    fireEvent.change(enName, { target: { value: "Merino Coat" } });

    fireEvent.click(screen.getByTestId("localized-tab-vi"));
    expect(screen.getByTestId("localized-tab-vi")).toHaveAttribute("aria-selected", "true");

    const viName = screen.getByLabelText(/Display Name/i) as HTMLInputElement;
    const viDesc = screen.getByLabelText(/Description/i) as HTMLTextAreaElement;
    expect(viName.value).toBe("");
    fireEvent.change(viName, { target: { value: "Áo khoác len" } });
    fireEvent.change(viDesc, { target: { value: "Thiết kế thủ công" } });

    expect(screen.getByTestId("localized-dot-vi")).toBeInTheDocument();

    const parsed = JSON.parse(screen.getByTestId("serialized").textContent || "{}");
    expect(parsed).toEqual({
      en: { name: "Merino Coat", description: "Tailored outerwear" },
      vi: { name: "Áo khoác len", description: "Thiết kế thủ công" },
    });
  });
});

describe("SSR locale resolution & cookie sync", () => {
  afterEach(() => {
    localStorage.clear();
    document.cookie = `${LOCALE_COOKIE_NAME}=; path=/; max-age=0`;
  });

  it("reads locale with precedence: ?lang query > cookie > Accept-Language > en default", () => {
    const queryWins = new Request("http://kuro-group.localhost:5173/catalog?lang=vi", {
      headers: {
        cookie: `${LOCALE_COOKIE_NAME}=en`,
        "accept-language": "en-US,en;q=0.9",
      },
    });
    expect(readLocaleFromRequest(queryWins)).toBe("vi");

    const cookieWins = new Request("http://kuro-group.localhost:5173/catalog", {
      headers: {
        cookie: `other=1; ${LOCALE_COOKIE_NAME}=vi`,
        "accept-language": "en-US,en;q=0.9",
      },
    });
    expect(readLocaleFromRequest(cookieWins)).toBe("vi");

    const acceptLangVi = new Request("http://kuro-group.localhost:5173/", {
      headers: { "accept-language": "vi-VN,vi;q=0.9,en;q=0.8" },
    });
    expect(readLocaleFromRequest(acceptLangVi)).toBe("vi");

    const acceptLangEnPriority = new Request("http://kuro-group.localhost:5173/", {
      headers: { "accept-language": "en-US,en;q=0.9,vi;q=0.7" },
    });
    expect(readLocaleFromRequest(acceptLangEnPriority)).toBe("en");

    const fallbackEn = new Request("http://kuro-group.localhost:5173/", {
      headers: { "accept-language": "ja-JP,fr;q=0.5" },
    });
    expect(readLocaleFromRequest(fallbackEn)).toBe("en");

    const zeroWeightVi = new Request("http://kuro-group.localhost:5173/", {
      headers: { "accept-language": "vi;q=0,en;q=0.8" },
    });
    expect(readLocaleFromRequest(zeroWeightVi)).toBe("en");
  });

  it("persists locale to both localStorage and modular_saas_locale cookie on toggle", () => {
    function LocaleTester() {
      const { locale, toggleLocale } = useLocale();
      return (
        <div>
          <span data-testid="active-locale">{locale}</span>
          <button type="button" onClick={toggleLocale}>
            Switch
          </button>
        </div>
      );
    }

    renderWithLocale(<LocaleTester />, "en");
    expect(screen.getByTestId("active-locale")).toHaveTextContent("en");

    fireEvent.click(screen.getByRole("button", { name: "Switch" }));
    expect(screen.getByTestId("active-locale")).toHaveTextContent("vi");
    expect(localStorage.getItem(STORAGE_KEYS.LOCALE)).toBe("vi");
    expect(document.cookie).toContain(`${LOCALE_COOKIE_NAME}=vi`);
    expect(document.documentElement.lang).toBe("vi");
  });

  it("accepts curated logos and workspace logo API paths in isSafeAssetUrl", () => {
    expect(isSafeAssetUrl(CURATED_LOGOS.LOGO_KURO)).toBe(true);
    expect(isSafeAssetUrl(CURATED_LOGOS.LOGO_VOLT)).toBe(true);
    expect(isSafeAssetUrl(API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO)).toBe(true);
    expect(isSafeAssetUrl(`${API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO}?v=2`)).toBe(true);
    expect(isSafeAssetUrl(`${API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO}-spoof`)).toBe(false);
    expect(isSafeAssetUrl(`${API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO}/../secret`)).toBe(false);
    expect(resolveAssetUrl(`${API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO}?v=2`)).toBe(
      `http://localhost:8000${API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO}?v=2`
    );
  });

  it("renders TranslationsPreviewCard without duplicate (EN / VI) suffix", () => {
    renderWithLocale(
      <TranslationsPreviewCard
        translations={{
          en: { name: "Wool Coat" },
          vi: { name: "Áo khoác len" },
        }}
        fields={[{ key: "name", label: "Name" }]}
      />
    );

    const card = screen.getByTestId("translations-preview-card");
    const heading = card.querySelector("h2");
    expect(heading).toHaveTextContent("Localized Content (EN / VI)");
    expect(heading?.textContent).not.toContain("(EN / VI) (EN / VI)");
    expect(screen.getByTestId("translations-preview-en")).toHaveTextContent("Wool Coat");
    expect(screen.getByTestId("translations-preview-vi")).toHaveTextContent("Áo khoác len");
  });
});

describe("Phase 3 APIs & schemas", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uploads company logo via FormData in portalApi.uploadLogo", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse({
        logo_url: `${API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO}?v=3`,
        version_lock: 4,
      })
    );

    const file = new File(["<svg/>"], "brand.svg", { type: "image/svg+xml" });
    const result = await portalApi.uploadLogo("tok-owner", file);

    expect(result.logo_url).toBe(`${API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO}?v=3`);
    expect(result.version_lock).toBe(4);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(API_ENDPOINTS.ADMIN_WORKSPACE_LOGO);
    expect(fetchSpy.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(fetchSpy.mock.calls[0]?.[1]?.body).toBeInstanceOf(FormData);
    const headers = new Headers(fetchSpy.mock.calls[0]?.[1]?.headers);
    expect(headers.get("Authorization")).toBe("Bearer tok-owner");
    expect(headers.get("Content-Type")).toBeNull();
  });

  it("passes lang & pagination params across Phase 3 public and admin paginated APIs", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "14" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "35" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "9" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "12" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "7" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "11" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "5" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "8" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "22" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "18" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "6" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "15" }))
      .mockResolvedValueOnce(mockJsonResponse([], 200, { "X-Total-Count": "4" }))
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            cloud_provider: "local",
            jobs: [],
            dlq: { "relay-fast": [], "pdf-batch": [] },
          },
          200,
          { "X-Total-Count": "19" }
        )
      );

    expect(
      (await commerceApi.listCategoriesPaginated("tok", { page: 2, pageSize: 10 })).total
    ).toBe(14);
    expect(
      (
        await commerceApi.publicCatalog("kuro-group", {
          lang: "vi",
          category: "apparel",
          page: 1,
          pageSize: 12,
        })
      ).total
    ).toBe(35);
    expect((await branchesApi.listPaginated("tok", { page: 1, pageSize: 20 })).total).toBe(9);
    expect((await teamApi.listPaginated("tok", { role: "seller", page: 1 })).total).toBe(12);
    expect((await inventoryApi.listStockPaginated("tok", { branchId: "b1", page: 1 })).total).toBe(
      7
    );
    expect((await inventoryApi.listTransfersPaginated("tok", { page: 2 })).total).toBe(11);
    expect((await blogApi.listAdminPaginated("tok", { q: "launch", page: 1 })).total).toBe(5);
    expect(
      (await blogApi.listPublicPaginated("kuro-group", { lang: "vi", page: 1, pageSize: 6 })).total
    ).toBe(8);
    expect((await lookupApi.listAdminPaginated("tok", { page: 1 })).total).toBe(22);
    expect((await lookupApi.listPublicPaginated("kuro-group", { lang: "vi", page: 2 })).total).toBe(
      18
    );
    expect(
      (await accountingApi.listJournalsPaginated("tok", { page: 1, pageSize: 20 })).total
    ).toBe(6);
    expect(
      (await hrmApi.listEmployeesPaginated("tok", { status: "active", page: 1, pageSize: 20 }))
        .total
    ).toBe(15);
    expect((await hrmApi.listPayrollPaginated("tok", { page: 1 })).total).toBe(4);
    const jobsRes = await jobsApi.listPaginated("tok", { page: 1, pageSize: 20 });
    expect(jobsRes.total).toBe(19);
    expect(jobsRes.items).toEqual([]);

    expect(fetchSpy.mock.calls[1]?.[0]).toContain(`${API_ENDPOINTS.PUBLIC_CATALOG}?`);
    expect(fetchSpy.mock.calls[1]?.[0]).toContain("lang=vi");
    expect(fetchSpy.mock.calls[7]?.[0]).toContain(`${API_ENDPOINTS.PUBLIC_BLOG}?lang=vi`);
    expect(fetchSpy.mock.calls[9]?.[0]).toContain(`${API_ENDPOINTS.PUBLIC_LOOKUP}?lang=vi`);
    expect(fetchSpy.mock.calls[11]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_HRM_EMPLOYEES}?status=active&page=1&page_size=20`
    );
  });

  it("parses Phase 3 schema fields with safe defaults", () => {
    expect(TranslationsMapSchema.parse(undefined)).toEqual({});

    const ui = WorkspaceUiConfigSchema.parse({
      company_id: "c1",
      slug: "kuro-group",
      industry: "fashion",
      schema_name: "company_kuro_group",
      brand_name: "Kuro",
      tagline: "Craft",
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
    });
    expect(ui.show_storefront_sidebar).toBe(true);
    expect(ui.storefront_sidebar).toEqual([]);
    expect(ui.home_featured_limit).toBe(4);
    expect(ui.home_blog_limit).toBe(3);
    expect(ui.home_lookup_limit).toBe(3);
    expect(ui.translations).toEqual({});

    const branch = BranchSchema.parse({
      id: "b1",
      code: "HQ",
      name: "Saigon HQ",
      city: "HCMC",
      address: "D1",
      manager_name: "Minh",
      is_headquarters: true,
      is_active: true,
      created_at: "2026-12-30T00:00:00Z",
    });
    expect(branch.description).toBe("");
    expect(branch.translations).toEqual({});

    const lookup = LookupRecordSchema.parse({
      id: "l1",
      record_code: "CERT-1",
      category: "warranty",
      subject_name: "Machine",
      status_badge: "verified",
      summary: "Active",
      details: {},
      query_fee_cents: 500,
      created_at: "2026-12-30T00:00:00Z",
    });
    expect(lookup.description).toBe("");
    expect(lookup.translations).toEqual({});

    const product = ProductSchema.parse({
      id: "p1",
      branch_id: null,
      category_id: null,
      category_name: null,
      category_slug: null,
      sku: "KURO-1",
      name: "Coat",
      description: "Wool",
      price_cents: 9900,
      currency: "USD",
      stock_qty: 5,
      is_active: true,
      seo_title: "Kuro Wool Coat",
      seo_description: null,
      translations: { vi: { name: "Áo khoác" } },
    });
    expect(product.seo_title).toBe("Kuro Wool Coat");
    expect(product.seo_description).toBeNull();
    expect(product.translations.vi?.name).toBe("Áo khoác");

    const portal = PublicPortalSchema.parse({
      company: {
        id: "c1",
        slug: "kuro-group",
        name: "Kuro",
        industry: "fashion",
        schema_name: "company_kuro_group",
        plan_code: "enterprise",
        enabled_modules: ["commerce"],
      },
      cloud_provider: "local",
      ui_config: ui,
      branches: [branch],
      categories: [],
      products: [product],
      blog_posts: [],
      lookup_records: [],
      total_products: 42,
      total_blog_posts: 11,
      total_lookup_records: 8,
    });
    expect(portal.total_products).toBe(42);
    expect(portal.total_blog_posts).toBe(11);
    expect(portal.total_lookup_records).toBe(8);
  });
});
