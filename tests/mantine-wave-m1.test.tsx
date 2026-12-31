import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { DatePickerInput, DatesProvider } from "@mantine/dates";
import { MantineProvider } from "@mantine/core";
import dayjs from "dayjs";
import "dayjs/locale/en";
import "dayjs/locale/vi";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { NotificationEvent } from "~/core/schemas";
import { mantineTheme } from "~/core/theme/mantineTheme";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { NotificationBell } from "~/core/ui/NotificationBell";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { ThemeToggle } from "~/core/ui/ThemeToggle";
import { DemoRoleButtons } from "~/domains/identity/DemoRoleButtons";
import { LoginView } from "~/domains/identity/LoginView";
import { MantineTestWrapper, renderWithMantine } from "./testUtils";

const mockLogin = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    token: null,
    loading: false,
    login: (...args: unknown[]) => mockLogin(...args),
    logout: vi.fn(),
  }),
}));

const SAMPLE_NOTIFICATION: NotificationEvent = {
  id: "notif-m1",
  channel: "tenant:kuro-group",
  event_type: "order.paid",
  severity: "success",
  title: "Order Paid",
  message: "Order #1001 settled.",
  metadata: {},
  request_id: null,
  read: false,
  created_at: "2026-12-30T10:00:00Z",
};

describe("Wave M1: Mantine v8 Foundation, Primitives & Auth Form", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("toggles color scheme (light <-> dark) via ThemeToggle safely without hydration mismatch", async () => {
    render(
      <MantineProvider theme={mantineTheme} defaultColorScheme="light" env="test">
        <LocaleProvider>
          <ThemeToggle />
        </LocaleProvider>
      </MantineProvider>
    );

    const toggleBtn = screen.getByTestId("theme-toggle-btn");
    expect(toggleBtn).toHaveAttribute("aria-label", "Switch to dark mode");

    fireEvent.click(toggleBtn);
    await waitFor(() => {
      expect(screen.getByTestId("theme-toggle-btn")).toHaveAttribute(
        "aria-label",
        "Switch to light mode"
      );
    });

    fireEvent.click(screen.getByTestId("theme-toggle-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("theme-toggle-btn")).toHaveAttribute(
        "aria-label",
        "Switch to dark mode"
      );
    });
  });

  it("renders identical light/dark toggle icons and defers dark aria-label until after mount for SSR hydration safety", async () => {
    window.localStorage.setItem("mantine-color-scheme-value", "dark");
    render(
      <MantineProvider theme={mantineTheme} defaultColorScheme="light" env="test">
        <LocaleProvider>
          <ThemeToggle />
        </LocaleProvider>
      </MantineProvider>
    );

    const toggleBtn = screen.getByTestId("theme-toggle-btn");
    // Both lightHidden/darkHidden icon wrappers always exist in DOM for zero-mismatch hydration
    expect(toggleBtn.querySelectorAll("svg").length).toBe(2);
    await waitFor(() => {
      expect(toggleBtn).toHaveAttribute("aria-label", "Switch to light mode");
    });
  });

  it("renders Mantine ConfirmDangerModal, closes on Cancel/Escape, and handles confirm + loading state", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    const { rerender } = renderWithMantine(
      <LocaleProvider>
        <ConfirmDangerModal
          open
          title="Delete workspace?"
          description="This action cannot be undone."
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      </LocaleProvider>
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAccessibleName("Delete workspace?");
    expect(screen.getByText("This action cannot be undone.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(2);

    // IME composing Escape must be ignored
    fireEvent.keyDown(document, { key: "Escape", isComposing: true });
    expect(onCancel).toHaveBeenCalledTimes(2);

    // data-mantine-stop-propagation="true" target must be ignored
    const stopTarget = document.createElement("input");
    stopTarget.setAttribute("data-mantine-stop-propagation", "true");
    document.body.appendChild(stopTarget);
    fireEvent.keyDown(stopTarget, { key: "Escape" });
    document.body.removeChild(stopTarget);
    expect(onCancel).toHaveBeenCalledTimes(2);

    rerender(
      <LocaleProvider>
        <ConfirmDangerModal
          open
          loading
          title="Delete workspace?"
          description="This action cannot be undone."
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      </LocaleProvider>
    );

    expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it("switches page and pageSize cleanly in Mantine PaginationBar", () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    renderWithMantine(
      <LocaleProvider>
        <PaginationBar
          page={2}
          pageSize={20}
          total={120}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </LocaleProvider>
    );

    expect(screen.getByTestId("pagination-total")).toHaveTextContent("Total: 120");
    expect(screen.getByTestId("pagination-page-indicator")).toHaveTextContent("Page 2 / 6");

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.change(screen.getByLabelText("Per page"), { target: { value: "50" } });
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
  });

  it("toggles Mantine NotificationBell popover, triggers onMarkAllRead, and hides action when canMarkAllRead=false", async () => {
    const onMarkAllRead = vi.fn().mockResolvedValue(undefined);

    const { rerender } = renderWithMantine(
      <LocaleProvider>
        <NotificationBell
          connected
          notifications={[SAMPLE_NOTIFICATION]}
          unreadCount={1}
          onMarkAllRead={onMarkAllRead}
          canMarkAllRead
        />
      </LocaleProvider>
    );

    expect(screen.getByTestId("notification-unread-badge")).toHaveTextContent("1");
    fireEvent.click(screen.getByTestId("notification-bell-btn"));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAccessibleName("Notifications");
    expect(dialog).toHaveTextContent("Order Paid");

    fireEvent.click(screen.getByTestId("notification-mark-read-btn"));
    await waitFor(() => {
      expect(onMarkAllRead).toHaveBeenCalledTimes(1);
    });

    rerender(
      <LocaleProvider>
        <NotificationBell
          connected
          notifications={[SAMPLE_NOTIFICATION]}
          unreadCount={1}
          onMarkAllRead={onMarkAllRead}
          canMarkAllRead={false}
        />
      </LocaleProvider>
    );
    expect(screen.queryByTestId("notification-mark-read-btn")).not.toBeInTheDocument();

    // Pressing Escape closes the popover cleanly
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByTestId("notification-popover")).not.toBeInTheDocument();
    });
  });

  it("validates invalid/empty email with @mantine/form and submits valid credentials in LoginView", async () => {
    mockLogin.mockResolvedValueOnce(undefined);

    render(
      <MantineTestWrapper>
        <MemoryRouter>
          <LocaleProvider>
            <LoginView redirectTo="/admin" />
          </LocaleProvider>
        </MemoryRouter>
      </MantineTestWrapper>
    );

    const emailInput = screen.getByLabelText(/Email/i);
    fireEvent.change(emailInput, { target: { value: "not-an-email" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Invalid email address")).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();

    // Switching to Vietnamese updates labels & validation feedback via i18n
    fireEvent.click(screen.getByRole("button", { name: /switch language/i }));
    expect(screen.getByLabelText(/Mật khẩu/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Chuyển ngôn ngữ/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập/i }));
    expect(await screen.findByText("Địa chỉ email không hợp lệ")).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();

    fireEvent.change(emailInput, { target: { value: "owner@kuro.dev" } });
    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith("owner@kuro.dev", expect.any(String));
    });
  });

  it("shows only matching company demo accounts on company host (kuro-group excludes volt.dev)", () => {
    const onSelect = vi.fn();
    renderWithMantine(
      <LocaleProvider>
        <DemoRoleButtons onSelect={onSelect} hostMode={{ kind: "company", slug: "kuro-group" }} />
      </LocaleProvider>
    );

    expect(screen.getByText("owner@kuro.dev")).toBeInTheDocument();
    expect(screen.getByText("seller@kuro.dev")).toBeInTheDocument();
    expect(screen.queryByText("owner@volt.dev")).not.toBeInTheDocument();
    expect(screen.queryByText("platform@nexus.dev")).not.toBeInTheDocument();
  });

  it("supports DatesProvider with dayjs en and vi locales cleanly", () => {
    expect(dayjs("2026-12-30").locale("en").format("MMMM")).toBe("December");
    expect(dayjs("2026-12-30").locale("vi").format("MMMM")).toMatch(/tháng 12/i);

    const { rerender } = render(
      <MantineProvider theme={mantineTheme} env="test">
        <DatesProvider settings={{ locale: "en", firstDayOfWeek: 1 }}>
          <DatePickerInput label="Settlement Date" value="2026-12-30" />
        </DatesProvider>
      </MantineProvider>
    );
    expect(screen.getByText(/December 30, 2026/i)).toBeInTheDocument();

    rerender(
      <MantineProvider theme={mantineTheme} env="test">
        <DatesProvider settings={{ locale: "vi", firstDayOfWeek: 1 }}>
          <DatePickerInput label="Ngày chốt" value="2026-12-30" />
        </DatesProvider>
      </MantineProvider>
    );
    expect(screen.getByText(/tháng 12 30, 2026/i)).toBeInTheDocument();
  });
});
