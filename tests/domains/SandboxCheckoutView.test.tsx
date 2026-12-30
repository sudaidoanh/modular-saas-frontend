import { fireEvent, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import { SandboxCheckoutView } from "~/domains/payments/SandboxCheckoutView";
import { meta as checkoutMeta } from "~/routes/checkout";

vi.mock("~/core/api/domainApis", () => ({
  paymentsApi: {
    simulateWebhook: vi.fn(),
  },
}));

describe("SandboxCheckoutView & checkout route meta", () => {
  it("emits Sandbox Checkout meta title without Admin suffix", () => {
    const tags = checkoutMeta();
    const titleTag = tags.find((t) => "title" in t) as { title: string } | undefined;
    expect(titleTag?.title).toContain("Sandbox Checkout");
    expect(titleTag?.title).not.toContain("Admin");
    expect(tags).toContainEqual({ name: "robots", content: "noindex, nofollow" });
  });

  it("renders LanguageSwitcher and localizes checkout field labels", () => {
    window.localStorage.clear();
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/checkout",
            state: {
              order: {
                order_id: "ord-1",
                order_number: "ORD-2026-0001",
                intent_id: "pi_sandbox_1234567890abcdef",
                total_cents: 4900,
                customer_email: "buyer@example.com",
              },
            },
          },
        ]}
      >
        <LocaleProvider>
          <SandboxCheckoutView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.getByText("Order")).toBeInTheDocument();
    expect(screen.getByText("Total (+1% Platform Fee Accrued)")).toBeInTheDocument();
    expect(screen.getByText("Intent")).toBeInTheDocument();
    expect(screen.getByText("Idempotency Key")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Switch language" }));

    expect(screen.getByText("Đơn hàng")).toBeInTheDocument();
    expect(screen.getByText("Tổng cộng (+1% Phí Nền tảng Ghi nhận)")).toBeInTheDocument();
    expect(screen.getByText("Mã giao dịch (Intent)")).toBeInTheDocument();
    expect(screen.getByText("Khóa Idempotency")).toBeInTheDocument();
  });

  it("renders a localized empty state with Back to Catalog CTA and ThemeToggle when visited directly without an order", () => {
    window.localStorage.clear();
    render(
      <MemoryRouter initialEntries={["/checkout"]}>
        <LocaleProvider>
          <SandboxCheckoutView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId("theme-toggle-btn")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No Active Checkout Session" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Catalog" })).toHaveAttribute(
      "href",
      "/catalog"
    );
  });
});
