import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { notifications } from "@mantine/notifications";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { authApi, customerPortalApi } from "~/core/api/domainApis";
import { ApiError, httpRequest, httpRequestBlob } from "~/core/api/httpClient";
import { APP_ROUTES, STORAGE_KEYS } from "~/core/constants";
import { en } from "~/core/i18n/en";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { Locale } from "~/core/i18n/types";
import { vi as viDict } from "~/core/i18n/vi";
import type { NotificationEvent } from "~/core/schemas";
import { HttpErrorBridge } from "~/core/ui/HttpErrorBridge";
import {
  highlightAndFocusValidationFields,
  localizeHttpErrorMessage,
  localizeValidationError,
} from "~/core/ui/HttpErrorFormatter";
import { LiveToastStack } from "~/core/ui/LiveToastStack";
import { NotificationBell } from "~/core/ui/NotificationBell";
import { localizeNotification } from "~/core/ui/NotificationLocalizer";
import { ForbiddenView } from "~/domains/identity/ForbiddenView";
import { TenantSidebarNav } from "~/domains/storefront/TenantSidebarNav";

function mockJsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function LocationProbe() {
  const loc = useLocation();
  return (
    <div data-testid="loc-probe">
      {loc.pathname}|{JSON.stringify(loc.state)}
    </div>
  );
}

function renderWithBridge(initialEntry: string, locale: Locale = "en", extra?: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocaleProvider initialLocale={locale}>
        <HttpErrorBridge />
        <Routes>
          <Route path={APP_ROUTES.LOGIN} element={<LocationProbe />} />
          <Route path={APP_ROUTES.FORBIDDEN} element={<ForbiddenView />} />
          <Route
            path="*"
            element={
              <div>
                <LocationProbe />
                {extra}
              </div>
            }
          />
        </Routes>
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("Global HTTP Status Handling (401/403/409/422/400), /403 Page & Localized Notifications", () => {
  const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;

  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    document.documentElement.lang = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.lang = "";
    HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
  });

  it("401 clears auth token, shows localized EN/VI toast, and redirects to /login; suppressAuthRedirect prevents redirect", async () => {
    const toastSpy = vi.spyOn(notifications, "show").mockImplementation(() => "id-1");
    window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, "expired-jwt");
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse({ detail: "Invalid or expired token" }, 401)
    );

    renderWithBridge("/admin/orders", "vi");

    await act(async () => {
      await expect(
        httpRequest("/api/admin/orders", { token: "expired-jwt" })
      ).rejects.toMatchObject({
        status: 401,
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId("loc-probe")).toHaveTextContent("/login");
    });
    expect(window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBeNull();
    expect(toastSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        color: "red",
        title: viDict.http401Title,
        message: viDict.http401Message,
      })
    );
  });

  it("does NOT redirect on 401 when suppressAuthRedirect is set (authApi.login & customerPortalApi.verifyCode)", async () => {
    const toastSpy = vi.spyOn(notifications, "show").mockImplementation(() => "id-2");
    window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, "keep-me");
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Invalid email or password" }, 401))
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Invalid OTP code" }, 401));

    renderWithBridge("/admin/settings", "en");

    await expect(authApi.login("a@b.com", "wrong")).rejects.toMatchObject({ status: 401 });
    await expect(customerPortalApi.verifyCode("a@b.com", "000000", "kuro")).rejects.toMatchObject({
      status: 401,
    });

    expect(screen.getByTestId("loc-probe")).toHaveTextContent("/admin/settings");
    expect(window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBe("keep-me");
    expect(toastSpy).not.toHaveBeenCalled();
  });

  it("authApi.me() and customerPortalApi.listOrders/listLookups suppress global 401 redirect & toast", async () => {
    const toastSpy = vi.spyOn(notifications, "show").mockImplementation(() => "id-sup");
    window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, "staff-jwt");
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Invalid or expired token" }, 401))
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Customer session expired" }, 401))
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Customer session expired" }, 401));

    renderWithBridge("/", "vi");

    await expect(authApi.me("stale-jwt")).rejects.toMatchObject({ status: 401 });
    await expect(customerPortalApi.listOrders("expired-otp", "kuro")).rejects.toMatchObject({
      status: 401,
    });
    await expect(customerPortalApi.listLookups("expired-otp", "kuro")).rejects.toMatchObject({
      status: 401,
    });

    expect(screen.getByTestId("loc-probe")).toHaveTextContent("/|");
    expect(window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBe("staff-jwt");
    expect(toastSpy).not.toHaveBeenCalled();
  });

  it("403 navigates to /403 with raw detail so live VI -> EN and EN -> VI switching dynamically localizes alert text", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse({ detail: "Missing permission: company:billing" }, 403)
    );

    renderWithBridge("/admin/billing", "vi");

    await act(async () => {
      await expect(httpRequest("/api/admin/billing", { token: "tok" })).rejects.toMatchObject({
        status: 403,
      });
    });

    expect(await screen.findByTestId("forbidden-view")).toBeInTheDocument();
    expect(screen.getByText("403")).toBeInTheDocument();
    expect(screen.getByText(viDict.http403PageTitle)).toBeInTheDocument();
    expect(screen.getByTestId("forbidden-reason-alert")).toHaveTextContent(
      "Thiếu quyền truy cập: company:billing"
    );

    // Toggle VI -> EN: raw detail re-localizes to English!
    fireEvent.click(screen.getByRole("button", { name: viDict.switchLanguageLabel }));
    expect(screen.getByText(en.http403PageTitle)).toBeInTheDocument();
    expect(screen.getByTestId("forbidden-reason-alert")).toHaveTextContent(
      "Missing permission: company:billing"
    );

    // Toggle EN -> VI: re-localizes back to Vietnamese!
    fireEvent.click(screen.getByRole("button", { name: en.switchLanguageLabel }));
    expect(screen.getByText(viDict.http403PageTitle)).toBeInTheDocument();
    expect(screen.getByText(viDict.http403GoBack)).toBeInTheDocument();
    expect(screen.getByText(viDict.http403BackHome)).toBeInTheDocument();
    expect(screen.getByText(viDict.http403SwitchAccount)).toBeInTheDocument();
    expect(screen.getByTestId("forbidden-reason-alert")).toHaveTextContent(
      "Thiếu quyền truy cập: company:billing"
    );
  });

  it("409 displays orange localized toast in EN and VI", async () => {
    const toastSpy = vi.spyOn(notifications, "show").mockImplementation(() => "id-409");
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Stale record version" }, 409))
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Stale record version" }, 409));

    const { unmount } = renderWithBridge("/admin/catalog", "en");
    await expect(httpRequest("/api/admin/products/1", { method: "PATCH" })).rejects.toMatchObject({
      status: 409,
    });
    const last409En = toastSpy.mock.calls.at(-1)?.[0];
    expect(last409En).toMatchObject({ color: "orange", title: en.http409Title });
    const rendered409En = render(
      <LocaleProvider initialLocale="en">{last409En?.message}</LocaleProvider>
    );
    expect(rendered409En.container).toHaveTextContent(en.httpErrStaleVersion);
    expect(rendered409En.getByTestId("request-id-badge")).toBeInTheDocument();
    rendered409En.unmount();
    unmount();

    renderWithBridge("/admin/catalog", "vi");
    await expect(httpRequest("/api/admin/products/1", { method: "PATCH" })).rejects.toMatchObject({
      status: 409,
    });
    const last409Vi = toastSpy.mock.calls.at(-1)?.[0];
    expect(last409Vi).toMatchObject({ color: "orange", title: viDict.http409Title });
    const rendered409Vi = render(
      <LocaleProvider initialLocale="vi">{last409Vi?.message}</LocaleProvider>
    );
    expect(rendered409Vi.container).toHaveTextContent(viDict.httpErrStaleVersion);
    expect(rendered409Vi.getByTestId("request-id-badge")).toBeInTheDocument();
    rendered409Vi.unmount();
  });

  it("422 parses FastAPI detail array, translates EN/VI, highlights & focuses DOM fields, and clears on input", async () => {
    const toastSpy = vi.spyOn(notifications, "show").mockImplementation(() => "id-422");
    const scrollIntoViewMock = vi.fn();
    HTMLElement.prototype.scrollIntoView = scrollIntoViewMock;

    const payload422 = {
      detail: [
        {
          loc: ["body", "brand_name"],
          msg: "String should have at least 2 characters",
          type: "string_too_short",
        },
        {
          loc: ["body", "price_cents"],
          msg: "Input should be greater than or equal to 0",
          type: "greater_than_equal",
        },
      ],
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(mockJsonResponse(payload422, 422));

    renderWithBridge(
      "/admin/builder",
      "vi",
      <form>
        <div className="mantine-InputWrapper-root">
          <input name="brandName" data-testid="brand-input" />
        </div>
        <div className="mantine-InputWrapper-root">
          <input name="price" data-testid="price-input" />
        </div>
      </form>
    );

    let thrown: unknown;
    try {
      await httpRequest("/api/admin/layout", { method: "PUT" });
    } catch (e) {
      thrown = e;
    }

    expect(thrown).toBeInstanceOf(ApiError);
    const apiErr = thrown as ApiError;
    expect(apiErr.status).toBe(422);
    expect(apiErr.fieldErrors).toHaveLength(2);
    expect(apiErr.fieldErrors[0]?.field).toBe("brand_name");
    expect(apiErr.fieldErrors[1]?.field).toBe("price_cents");
    expect(apiErr.message).not.toContain("[object Object]");

    const brandInput = screen.getByTestId("brand-input");
    const priceInput = screen.getByTestId("price-input");
    expect(brandInput).toHaveAttribute("data-msb-field-error", "true");
    expect(brandInput).toHaveAttribute("aria-invalid", "true");
    expect(priceInput).toHaveAttribute("data-msb-field-error", "true");
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(brandInput);

    const alerts = screen.getAllByRole("alert");
    expect(alerts.some((el) => el.textContent?.includes("Tối thiểu 2 ký tự"))).toBe(true);
    expect(alerts.some((el) => el.textContent?.includes("Tối thiểu 0"))).toBe(true);

    const last422 = toastSpy.mock.calls.at(-1)?.[0];
    expect(last422).toMatchObject({ color: "red", title: viDict.http422Title });
    const rendered422 = render(
      <LocaleProvider initialLocale="vi">{last422?.message}</LocaleProvider>
    );
    expect(rendered422.container).toHaveTextContent("Tối thiểu 2 ký tự");
    expect(rendered422.getByTestId("request-id-badge")).toBeInTheDocument();
    rendered422.unmount();

    // Editing the input clears its field highlight and alert message automatically
    fireEvent.input(brandInput, { target: { value: "Kuro" } });
    expect(brandInput).not.toHaveAttribute("data-msb-field-error");
    expect(brandInput).not.toHaveAttribute("aria-invalid");

    // Verify EN validation formatting too
    expect(localizeValidationError(apiErr.fieldErrors[0]!, "en", en)).toBe("Minimum 2 characters");
    expect(
      localizeValidationError(
        { field: "email", loc: ["body", "email"], msg: "Field required", type: "missing" },
        "vi",
        viDict
      )
    ).toBe(viDict.httpValidationMissing);
    expect(highlightAndFocusValidationFields([], "en", en)).toBe(0);
  });

  it("400 shows localized red toast in EN & VI (including httpRequestBlob raw failures) and forwards Accept-Language", async () => {
    const toastSpy = vi.spyOn(notifications, "show").mockImplementation(() => "id-400");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Insufficient stock" }, 400))
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Cannot delete active branch" }, 400));

    renderWithBridge("/admin/inventory", "vi");

    await expect(
      httpRequest("/api/admin/inventory/transfer", { method: "POST" })
    ).rejects.toMatchObject({
      status: 400,
    });
    expect(new Headers(fetchSpy.mock.calls[0]?.[1]?.headers).get("Accept-Language")).toBe("vi");
    const last400 = toastSpy.mock.calls.at(-1)?.[0];
    expect(last400).toMatchObject({ color: "red", title: viDict.http400Title });
    const rendered400 = render(
      <LocaleProvider initialLocale="vi">{last400?.message}</LocaleProvider>
    );
    expect(rendered400.container).toHaveTextContent(viDict.httpErrInsufficientStock);
    expect(rendered400.getByTestId("request-id-badge")).toBeInTheDocument();
    rendered400.unmount();

    await expect(
      httpRequestBlob("/api/admin/jobs/1/download", { token: "tok" })
    ).rejects.toMatchObject({
      status: 400,
    });
    const last400Blob = toastSpy.mock.calls.at(-1)?.[0];
    expect(last400Blob).toMatchObject({ color: "red", title: viDict.http400Title });
    const rendered400Blob = render(
      <LocaleProvider initialLocale="vi">{last400Blob?.message}</LocaleProvider>
    );
    expect(rendered400Blob.container).toHaveTextContent("Không thể xóa: active branch");
    expect(rendered400Blob.getByTestId("request-id-badge")).toBeInTheDocument();
    rendered400Blob.unmount();

    expect(localizeHttpErrorMessage("Insufficient stock", 400, "en", en)).toBe(
      en.httpErrInsufficientStock
    );
  });

  it("localizes NotificationBell & LiveToastStack live on EN <-> VI switch across backend event types", () => {
    const sampleEvents: NotificationEvent[] = [
      {
        id: "n-ticket",
        channel: "tenant:kuro-group",
        event_type: "support.ticket_updated",
        severity: "info",
        title: "Ticket Updated TKT-2026-009",
        message: "Ticket TKT-2026-009 moved to investigating",
        metadata: {},
        request_id: null,
        read: false,
        created_at: "2026-12-30T14:25:00",
      },
      {
        id: "n-order",
        channel: "tenant:kuro-group",
        event_type: "order.paid",
        severity: "success",
        title: "Order Paid",
        message: "Order #1001 settled.",
        metadata: {},
        request_id: null,
        read: false,
        created_at: "2026-12-30T14:25:00",
      },
      {
        id: "n-chat",
        channel: "tenant:kuro-group",
        event_type: "message.tenant_received",
        severity: "info",
        title: "New message from Alice",
        message: "Please check SKU-001 stock!",
        metadata: {},
        request_id: null,
        read: true,
        created_at: "2026-12-30T14:25:00",
      },
    ];

    render(
      <LocaleProvider initialLocale="en">
        <LanguageSwitcher />
        <NotificationBell
          connected
          notifications={sampleEvents}
          unreadCount={2}
          onMarkAllRead={vi.fn()}
        />
        <LiveToastStack toasts={[sampleEvents[0]!]} onDismiss={vi.fn()} />
      </LocaleProvider>
    );

    fireEvent.click(screen.getByTestId("notification-bell-btn"));
    const popover = screen.getByTestId("notification-popover");
    expect(popover).toHaveTextContent("Order Paid");
    expect(popover).toHaveTextContent("Order #1001 settled.");
    expect(popover).toHaveTextContent("support.ticket_updated");
    expect(popover).toHaveTextContent("Dec 30, 2026, 2:25 PM");
    expect(screen.getByTestId("live-toast-n-ticket")).toHaveTextContent(
      "Ticket Updated TKT-2026-009"
    );

    // Toggle live to VI -> notifications & toasts immediately re-translate!
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: en.switchLanguageLabel }));
    });

    expect(popover).toHaveTextContent("Cập nhật phiếu hỗ trợ (TKT-2026-009)");
    expect(popover).toHaveTextContent(
      'Phiếu TKT-2026-009 đã chuyển sang trạng thái "Đang điều tra".'
    );
    expect(popover).toHaveTextContent("Cập nhật phiếu hỗ trợ");
    expect(popover).toHaveTextContent("Đơn hàng đã thanh toán");
    expect(popover).toHaveTextContent("Đơn hàng #1001 đã thanh toán.");
    expect(popover).toHaveTextContent("Tin nhắn mới trong doanh nghiệp — Alice");
    expect(popover).toHaveTextContent("Please check SKU-001 stock!");
    expect(popover).toHaveTextContent("30/12/2026 14:25");
    expect(screen.getByTestId("live-toast-n-ticket")).toHaveTextContent(
      "Cập nhật phiếu hỗ trợ (TKT-2026-009)"
    );

    // Spot-check additional backend event types in localizeNotification
    const scaledVi = localizeNotification(
      {
        id: "n-scale",
        channel: "platform",
        event_type: "outbox.queue_scaled_up",
        severity: "warning",
        title: "Outbox Queue Scaled Up",
        message: "Active partitions increased to 4 under burst load.",
        metadata: {},
        request_id: null,
        read: false,
        created_at: "2026-12-30T14:25:00",
      },
      "vi",
      viDict
    );
    expect(scaledVi.eventLabel).toBe("Mở rộng hàng đợi Outbox");
    expect(scaledVi.message).toContain("4");

    const modVi = localizeNotification(
      {
        id: "n-mod",
        channel: "tenant:kuro-group",
        event_type: "module.subscribed",
        severity: "success",
        title: "Module Subscribed",
        message: "Module accounting subscribed.",
        metadata: {},
        request_id: null,
        read: false,
        created_at: "2026-12-30T14:25:00",
      },
      "vi",
      viDict
    );
    expect(modVi.eventLabel).toBe("Đăng ký module");
    expect(modVi.message).toBe("Module accounting đã được đăng ký.");

    // Preserves #1001 in VI order title and strips punctuation on refunded messages (never "(.)")
    const orderTitleVi = localizeNotification(
      {
        id: "n-ord-num",
        channel: "tenant:kuro-group",
        event_type: "order.paid",
        severity: "success",
        title: "Order #1001 Paid",
        message: "Order #1001 settled.",
        metadata: {},
        request_id: null,
        read: false,
        created_at: "2026-12-30T14:25:00",
      },
      "vi",
      viDict
    );
    expect(orderTitleVi.title).toBe("Đơn hàng đã thanh toán (#1001)");

    const refundVi = localizeNotification(
      {
        id: "n-ref",
        channel: "tenant:kuro-group",
        event_type: "order.refunded",
        severity: "warning",
        title: "Order #1001 Refunded",
        message: "Order #1001 refunded.",
        metadata: {},
        request_id: null,
        read: false,
        created_at: "2026-12-30T14:25:00",
      },
      "vi",
      viDict
    );
    expect(refundVi.title).toBe("Đã hoàn tiền đơn hàng (#1001)");
    expect(refundVi.message).toBe("Đơn hàng #1001 đã hoàn tiền.");
    expect(refundVi.message).not.toContain("(.)");
  });

  it("TenantSidebarNav deduplicates Customer Portal when configuredItems already includes /my-portal", () => {
    render(
      <MemoryRouter>
        <LocaleProvider initialLocale="en">
          <TenantSidebarNav
            enabledModules={["commerce"]}
            configuredItems={[
              { id: "home", label: "Overview", path: APP_ROUTES.HOME, enabled: true },
              { id: "portal", label: "Customer Portal", path: APP_ROUTES.MY_PORTAL, enabled: true },
            ]}
            categories={[]}
            branches={[]}
            activePath={APP_ROUTES.HOME}
            accent="#0F766E"
          />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.getAllByRole("link", { name: "Customer Portal" })).toHaveLength(1);
    expect(screen.getAllByRole("link", { name: "Modular Workspace" })).toHaveLength(1);
  });
});
