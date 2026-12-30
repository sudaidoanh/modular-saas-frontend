import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { en } from "~/core/i18n/en";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { Locale } from "~/core/i18n/types";
import { vi as viDict } from "~/core/i18n/vi";
import { StatusBadge, formatLocalizedDateTime, translateEnum } from "~/core/ui/StatusBadge";
import { renderWithMantine } from "../testUtils";

function renderBadge(ui: React.ReactElement, locale: Locale = "en") {
  return renderWithMantine(<LocaleProvider initialLocale={locale}>{ui}</LocaleProvider>);
}

describe("translateEnum", () => {
  it("translates roles, statuses, plans, account types, and accruals in EN and VI", () => {
    expect(translateEnum("company_owner", en)).toBe("Company Owner");
    expect(translateEnum("company_owner", viDict)).toBe("Chủ sở hữu Công ty");

    expect(translateEnum("branch_manager", en)).toBe("Branch Manager");
    expect(translateEnum("branch_manager", viDict)).toBe("Quản lý Chi nhánh");

    expect(translateEnum("maintenance_tech", en)).toBe("Maintenance Technician");
    expect(translateEnum("maintenance_tech", viDict)).toBe("Kỹ thuật viên Bảo trì");

    expect(translateEnum("pending_payment", en)).toBe("Pending Payment");
    expect(translateEnum("pending_payment", viDict)).toBe("Chờ thanh toán");

    expect(translateEnum("partially_refunded", en)).toBe("Partially Refunded");
    expect(translateEnum("partially_refunded", viDict)).toBe("Hoàn tiền một phần");

    expect(translateEnum("dead_lettered", en)).toBe("Dead-Lettered");
    expect(translateEnum("dead_lettered", viDict)).toBe("Đưa vào DLQ");

    expect(translateEnum("enterprise", en)).toBe("Enterprise");
    expect(translateEnum("enterprise", viDict)).toBe("Gói Doanh nghiệp");

    expect(translateEnum("liability", en)).toBe("Liability");
    expect(translateEnum("liability", viDict)).toBe("Nợ phải trả");

    expect(translateEnum("refund_reversal", en)).toBe("Refund Reversal (-1%)");
    expect(translateEnum("refund_reversal", viDict)).toBe("Hoàn trả phí do hoàn tiền (-1%)");
  });

  it("normalizes uppercase/hyphenated enum values and title-cases unknown custom strings", () => {
    expect(translateEnum("ENTERPRISE", viDict)).toBe("Gói Doanh nghiệp");
    expect(translateEnum("pending-payment", en)).toBe("Pending Payment");
    expect(translateEnum("custom_vip_tier", en)).toBe("Custom Vip Tier");
    expect(translateEnum("custom_vip_tier", viDict)).toBe("Custom Vip Tier");
    expect(translateEnum("   ", en)).toBe("—");
  });
});

describe("StatusBadge", () => {
  it("renders translated English status, role, plan, and accountType badges with semantic colors", () => {
    renderBadge(
      <div>
        <StatusBadge value="paid" />
        <StatusBadge value="pending_payment" />
        <StatusBadge value="dead_lettered" />
        <StatusBadge value="draft" />
        <StatusBadge value="company_owner" kind="role" size="xs" />
        <StatusBadge value="growth" kind="plan" size="md" />
        <StatusBadge value="revenue" kind="accountType" />
      </div>,
      "en"
    );

    const paid = screen.getByText("Paid").closest("[data-status-color]");
    expect(paid).toHaveAttribute("data-status-color", "teal");

    const pending = screen.getByText("Pending Payment").closest("[data-status-color]");
    expect(pending).toHaveAttribute("data-status-color", "yellow");

    const dlq = screen.getByText("Dead-Lettered").closest("[data-status-color]");
    expect(dlq).toHaveAttribute("data-status-color", "red");

    const draft = screen.getByText("Draft").closest("[data-status-color]");
    expect(draft).toHaveAttribute("data-status-color", "gray");

    expect(screen.getByText("Company Owner")).toBeInTheDocument();
    expect(screen.getByText("Growth")).toBeInTheDocument();
    expect(screen.getByText("Revenue")).toBeInTheDocument();
  });

  it("renders Vietnamese labels when locale is vi and falls back gracefully on custom strings", () => {
    renderBadge(
      <div>
        <StatusBadge value="paid" />
        <StatusBadge value="partially_refunded" />
        <StatusBadge value="overdue" />
        <StatusBadge value="customer_service" kind="role" />
        <StatusBadge value="starter" kind="plan" />
        <StatusBadge value="custom_badge_state" />
      </div>,
      "vi"
    );

    expect(screen.getByText("Đã thanh toán")).toBeInTheDocument();
    expect(screen.getByText("Hoàn tiền một phần")).toBeInTheDocument();
    expect(screen.getByText("Quá hạn")).toBeInTheDocument();
    expect(screen.getByText("Chăm sóc Khách hàng")).toBeInTheDocument();
    expect(screen.getByText("Gói Khởi đầu")).toBeInTheDocument();
    expect(screen.getByText("Custom Badge State")).toBeInTheDocument();
  });
});

describe("formatLocalizedDateTime", () => {
  it("formats local ISO timestamps in EN and VI with and without time", () => {
    const sample = "2026-12-30T14:25:00";

    expect(formatLocalizedDateTime(sample, "en")).toBe("Dec 30, 2026, 2:25 PM");
    expect(formatLocalizedDateTime(sample, "en", false)).toBe("Dec 30, 2026");

    expect(formatLocalizedDateTime(sample, "vi")).toBe("30/12/2026 14:25");
    expect(formatLocalizedDateTime(sample, "vi", false)).toBe("30/12/2026");
  });

  it("handles timezone-aware backend ISO strings cleanly", () => {
    const backendIso = "2026-12-30T14:20:13.758717+00:00";
    expect(formatLocalizedDateTime(backendIso, "vi")).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
    expect(formatLocalizedDateTime(backendIso, "en")).toMatch(
      /^[A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2} (AM|PM)$/
    );
  });

  it("returns em-dash on null, undefined, empty, or invalid input", () => {
    expect(formatLocalizedDateTime(null, "en")).toBe("—");
    expect(formatLocalizedDateTime(undefined, "vi")).toBe("—");
    expect(formatLocalizedDateTime("", "en")).toBe("—");
    expect(formatLocalizedDateTime("   ", "vi")).toBe("—");
    expect(formatLocalizedDateTime("not-a-valid-date", "en")).toBe("—");
  });
});
