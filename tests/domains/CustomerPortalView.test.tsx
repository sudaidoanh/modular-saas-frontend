import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { SEO_DEFAULTS, STORAGE_KEYS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { CustomerOrder, CustomerUnlockedLookup } from "~/core/schemas";
import { CustomerPortalView } from "~/domains/customer_portal/CustomerPortalView";
import { meta as myPortalMeta } from "~/routes/my-portal";

const mockRequestCode = vi.fn();
const mockVerifyCode = vi.fn();
const mockListOrders = vi.fn();
const mockListLookups = vi.fn();
const mockDetectBrowserHostMode = vi.fn();

vi.mock("~/core/api/domainApis", () => ({
  customerPortalApi: {
    requestCode: (...args: unknown[]) => mockRequestCode(...args),
    verifyCode: (...args: unknown[]) => mockVerifyCode(...args),
    listOrders: (...args: unknown[]) => mockListOrders(...args),
    listLookups: (...args: unknown[]) => mockListLookups(...args),
  },
}));

vi.mock("~/core/tenant/tenantHost", async () => {
  const actual = await vi.importActual<typeof import("~/core/tenant/tenantHost")>(
    "~/core/tenant/tenantHost"
  );
  return {
    ...actual,
    detectBrowserHostMode: () => mockDetectBrowserHostMode(),
  };
});

const SAMPLE_ORDERS: CustomerOrder[] = [
  {
    id: "ord-1",
    order_number: "ORD-2026-0042",
    branch_name: "Saigon HQ",
    status: "refunded",
    payment_status: "partially_refunded",
    total_cents: 12500,
    refunded_cents: 2500,
    currency: "USD",
    created_at: "2026-12-15T10:30:00Z",
    items: [
      {
        sku: "ESP-001",
        product_name: "Single Origin Espresso",
        quantity: 2,
        unit_price_cents: 5000,
      },
      {
        sku: "MUG-009",
        product_name: "Ceramic Tasting Cup",
        quantity: 1,
        unit_price_cents: 2500,
      },
    ],
    refunds: [
      {
        amount_cents: 2500,
        reason: "Damaged ceramic cup in transit",
        created_at: "2026-12-16T08:00:00Z",
      },
    ],
  },
];

const SAMPLE_LOOKUPS: CustomerUnlockedLookup[] = [
  {
    id: "lu-1",
    record_code: "CERT-2026-991",
    category: "warranty",
    subject_name: "La Marzocco Linea Mini",
    status_badge: "verified",
    summary: "Authentic factory warranty valid through 2028",
    details: {
      serial_number: "LM-991-VN",
      inspected_by: "Kuro QA Lab",
      valid_until: "2028-12-31",
    },
    fee_cents: 500,
    unlocked_at: "2026-12-14T14:20:00Z",
    created_at: "2026-12-14T14:19:00Z",
  },
];

const COMPANY_SLUG = "kuro-group";
const EXPECTED_STORAGE_KEY = `${STORAGE_KEYS.CUSTOMER_TOKEN_PREFIX}${COMPANY_SLUG}`;

function renderView() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <CustomerPortalView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("CustomerPortalView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    window.localStorage.clear();
    mockDetectBrowserHostMode.mockReturnValue({ kind: "company", slug: COMPANY_SLUG });
    mockRequestCode.mockResolvedValue({
      status: "sent",
      email: "buyer@example.com",
      expires_in_seconds: 600,
      sandbox_otp_hint: "482910",
    });
    mockVerifyCode.mockResolvedValue({
      customer_token: "customer-jwt-token-xyz",
      email: "buyer@example.com",
      company_slug: COMPANY_SLUG,
    });
    mockListOrders.mockResolvedValue(SAMPLE_ORDERS);
    mockListLookups.mockResolvedValue(SAMPLE_LOOKUPS);
  });

  it("emits noindex, nofollow robots meta on /my-portal route", () => {
    const tags = myPortalMeta();
    expect(tags).toContainEqual({ name: "robots", content: "noindex, nofollow" });
  });

  it("requests an OTP code via customerPortalApi.requestCode and shows Mailpit link + sandbox hint", async () => {
    renderView();

    const emailInput = screen.getByLabelText(/Email/i);
    fireEvent.change(emailInput, { target: { value: "buyer@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send Verification Code" }));

    await waitFor(() => {
      expect(mockRequestCode).toHaveBeenCalledWith("buyer@example.com", COMPANY_SLUG);
    });

    const notice = await screen.findByTestId("otp-requested-notice");
    expect(notice).toBeInTheDocument();
    const mailpitLink = screen.getByRole("link", { name: /Mailpit/i });
    expect(mailpitLink).toHaveAttribute("href", SEO_DEFAULTS.DEFAULT_MAILPIT_URL);
    expect(screen.getByTestId("otp-sandbox-hint")).toHaveTextContent("482910");
  });

  it("verifies OTP, stores token in company-scoped sessionStorage without touching localStorage, loads orders & lookups, and switches tabs cleanly", async () => {
    window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, "admin-secret-token");
    renderView();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "buyer@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send Verification Code" }));

    const otpInput = await screen.findByLabelText(/Verification Code/i);
    fireEvent.change(otpInput, { target: { value: "482910" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify & Sign In" }));

    await waitFor(() => {
      expect(mockVerifyCode).toHaveBeenCalledWith("buyer@example.com", "482910", COMPANY_SLUG);
    });

    await waitFor(() => {
      expect(mockListOrders).toHaveBeenCalledWith("customer-jwt-token-xyz", COMPANY_SLUG);
      expect(mockListLookups).toHaveBeenCalledWith("customer-jwt-token-xyz", COMPANY_SLUG);
    });

    // Token persisted in company-scoped sessionStorage; admin localStorage untouched
    expect(window.sessionStorage.getItem(EXPECTED_STORAGE_KEY)).toBe("customer-jwt-token-xyz");
    expect(window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBe("admin-secret-token");
    expect(window.localStorage.getItem(EXPECTED_STORAGE_KEY)).toBeNull();

    // Verified email shown in header
    expect(await screen.findByTestId("verified-customer-email")).toHaveTextContent(
      "buyer@example.com"
    );

    // Orders tab active by default showing order number, branch, items, total, refunded & refund history
    const orderCard = await screen.findByTestId("customer-order-ord-1");
    expect(orderCard).toHaveTextContent("ORD-2026-0042");
    expect(orderCard).toHaveTextContent("Saigon HQ");
    expect(orderCard).toHaveTextContent("Single Origin Espresso");
    expect(orderCard).toHaveTextContent("ESP-001");
    expect(orderCard).toHaveTextContent("$125.00");
    expect(orderCard).toHaveTextContent("$25.00");
    expect(orderCard).toHaveTextContent("Damaged ceramic cup in transit");

    // Switch to Unlocked Lookups tab
    fireEvent.click(screen.getByRole("tab", { name: /Unlocked Lookups/i }));

    const lookupCard = await screen.findByTestId("customer-lookup-lu-1");
    expect(lookupCard).toHaveTextContent("CERT-2026-991");
    expect(lookupCard).toHaveTextContent("La Marzocco Linea Mini");
    expect(lookupCard).toHaveTextContent("LM-991-VN");
    expect(lookupCard).toHaveTextContent("Kuro QA Lab");
    expect(lookupCard).toHaveTextContent("Verified & Unlocked");
  });

  it("restores an existing sessionStorage token on mount and clears session cleanly on Sign Out", async () => {
    window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, "admin-secret-token");
    window.sessionStorage.setItem(EXPECTED_STORAGE_KEY, "persisted-customer-token");
    window.sessionStorage.setItem(`${EXPECTED_STORAGE_KEY}_email`, "returning@example.com");

    renderView();

    await waitFor(() => {
      expect(mockListOrders).toHaveBeenCalledWith("persisted-customer-token", COMPANY_SLUG);
      expect(mockListLookups).toHaveBeenCalledWith("persisted-customer-token", COMPANY_SLUG);
    });

    expect(await screen.findByTestId("verified-customer-email")).toHaveTextContent(
      "returning@example.com"
    );

    fireEvent.click(screen.getByRole("button", { name: "Exit Customer Portal" }));

    expect(window.sessionStorage.getItem(EXPECTED_STORAGE_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(`${EXPECTED_STORAGE_KEY}_email`)).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBe("admin-secret-token");
    expect(await screen.findByRole("button", { name: "Send Verification Code" })).toBeVisible();
  });

  it("shows an error banner and does not persist session when OTP verification fails", async () => {
    mockVerifyCode.mockRejectedValueOnce(new Error("Invalid or expired OTP code"));
    renderView();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "buyer@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send Verification Code" }));

    const otpInput = await screen.findByLabelText(/Verification Code/i);
    fireEvent.change(otpInput, { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify & Sign In" }));

    expect(await screen.findByTestId("customer-portal-error")).toHaveTextContent(
      "Invalid or expired OTP code"
    );
    expect(window.sessionStorage.getItem(EXPECTED_STORAGE_KEY)).toBeNull();
    expect(mockListOrders).not.toHaveBeenCalled();
  });

  it("keeps customer session intact and shows error banner on 500 or network errors", async () => {
    window.sessionStorage.setItem(EXPECTED_STORAGE_KEY, "persisted-customer-token");
    window.sessionStorage.setItem(`${EXPECTED_STORAGE_KEY}_email`, "returning@example.com");
    mockListOrders.mockRejectedValueOnce(new ApiError("Internal server error", 500));

    renderView();

    expect(await screen.findByTestId("customer-portal-error")).toHaveTextContent(
      "Internal server error"
    );
    expect(window.sessionStorage.getItem(EXPECTED_STORAGE_KEY)).toBe("persisted-customer-token");
    expect(screen.getByTestId("verified-customer-email")).toHaveTextContent(
      "returning@example.com"
    );
    expect(screen.getByRole("button", { name: "Exit Customer Portal" })).toBeVisible();
  });

  it("clears customer session and signs out when backend returns 401 or 403", async () => {
    window.sessionStorage.setItem(EXPECTED_STORAGE_KEY, "expired-customer-token");
    window.sessionStorage.setItem(`${EXPECTED_STORAGE_KEY}_email`, "returning@example.com");
    mockListOrders.mockRejectedValueOnce(new ApiError("Customer token expired", 401));

    renderView();

    expect(await screen.findByTestId("customer-portal-error")).toHaveTextContent(
      "Customer token expired"
    );
    expect(window.sessionStorage.getItem(EXPECTED_STORAGE_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(`${EXPECTED_STORAGE_KEY}_email`)).toBeNull();
    expect(await screen.findByRole("button", { name: "Send Verification Code" })).toBeVisible();
  });

  it("deduplicates identical order status and payment_status badges (no PAID PAID)", async () => {
    window.sessionStorage.setItem(EXPECTED_STORAGE_KEY, "persisted-customer-token");
    window.sessionStorage.setItem(`${EXPECTED_STORAGE_KEY}_email`, "buyer@example.com");
    mockListOrders.mockResolvedValueOnce([
      {
        ...SAMPLE_ORDERS[0],
        id: "ord-paid",
        order_number: "ORD-2026-0099",
        status: "paid",
        payment_status: "paid",
        refunded_cents: 0,
        refunds: [],
      },
    ]);

    renderView();

    const orderCard = await screen.findByTestId("customer-order-ord-paid");
    const paidBadges = Array.from(orderCard.querySelectorAll("span")).filter(
      (el) => el.textContent?.trim().toLowerCase() === "paid"
    );
    expect(paidBadges).toHaveLength(1);
  });

  it("renders custom company logo from initialPortal and has no Switch Company link", () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <CustomerPortalView
            initialPortal={{
              company: {
                id: "comp-1",
                slug: "kuro-group",
                name: "Kuro Commerce Group",
                industry: "fashion",
                schema_name: "company_kuro_group",
                plan_code: "enterprise",
                enabled_modules: ["commerce"],
                version_lock: 1,
              },
              cloud_provider: "local",
              ui_config: {
                company_id: "comp-1",
                slug: "kuro-group",
                industry: "fashion",
                schema_name: "company_kuro_group",
                brand_name: "Kuro Commerce Group",
                tagline: "Enterprise",
                logo_url: "/images/logo-kuro.svg",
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
              branches: [],
              categories: [],
              products: [],
              blog_posts: [],
              lookup_records: [],
            }}
          />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId("tenant-brand-logo")).toHaveAttribute("src", "/images/logo-kuro.svg");
    expect(screen.queryByRole("link", { name: /Switch Company/i })).not.toBeInTheDocument();
  });
});
