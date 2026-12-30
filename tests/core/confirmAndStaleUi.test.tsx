import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import {
  ApiError,
  generateIdempotencyKey,
  httpRequest,
  isConflictError,
} from "~/core/api/httpClient";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";

function renderWithLocale(ui: React.ReactNode) {
  return render(<LocaleProvider>{ui}</LocaleProvider>);
}

describe("ConfirmDangerModal", () => {
  it("returns null when closed", () => {
    const { container } = renderWithLocale(
      <ConfirmDangerModal
        open={false}
        title="Delete item?"
        description="Cannot undo"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders accessible dialog, handles confirm, cancel, backdrop click, and Escape key", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    renderWithLocale(
      <ConfirmDangerModal
        open
        title="Archive branch?"
        description="This branch will be deactivated."
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleName("Archive branch?");
    expect(screen.getByText("This branch will be deactivated.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onCancel).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(3);

    fireEvent.click(screen.getByTestId("confirm-danger-backdrop"));
    expect(onCancel).toHaveBeenCalledTimes(4);
  });

  it("blocks Escape, backdrop click, and button clicks while loading", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    renderWithLocale(
      <ConfirmDangerModal
        open
        loading
        variant="warning"
        title="Lock period?"
        description="Blocks postings"
        confirmLabel="Lock Now"
        cancelLabel="Keep Open"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(screen.getByRole("button", { name: "Lock Now" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Keep Open" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByTestId("confirm-danger-backdrop"));
    expect(onCancel).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe("StaleVersionBanner", () => {
  it("renders conflict alert with custom message and triggers onReload", () => {
    const onReload = vi.fn();
    renderWithLocale(
      <StaleVersionBanner
        message="Expected v1, current v2 — reload and retry"
        onReload={onReload}
      />
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(/409 Conflict/i)).toBeInTheDocument();
    expect(screen.getByText("Expected v1, current v2 — reload and retry")).toBeInTheDocument();

    const reloadBtn = screen.getByRole("button", { name: "Reload latest" });
    expect(reloadBtn).toBeEnabled();
    fireEvent.click(reloadBtn);
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it("disables reload button while reloading and shows default localized message", () => {
    renderWithLocale(<StaleVersionBanner onReload={vi.fn()} reloading />);
    expect(screen.getByText(/Another session modified this record/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload latest" })).toBeDisabled();
  });
});

describe("httpClient Idempotency-Key & conflict helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("attaches Idempotency-Key header when provided and omits it when blank", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );

    await httpRequest("/api/admin/branches", {
      method: "POST",
      token: "tok-1",
      idempotencyKey: "branch-abc-123",
      body: JSON.stringify({ code: "HQ" }),
    });
    const sentHeaders = new Headers(fetchSpy.mock.calls[0]?.[1]?.headers);
    expect(sentHeaders.get("Idempotency-Key")).toBe("branch-abc-123");

    await httpRequest("/api/admin/branches", {
      method: "POST",
      token: "tok-1",
      idempotencyKey: "   ",
      body: JSON.stringify({ code: "HQ2" }),
    });
    const blankHeaders = new Headers(fetchSpy.mock.calls[1]?.[1]?.headers);
    expect(blankHeaders.get("Idempotency-Key")).toBeNull();
  });

  it("generates prefixed unique idempotency keys and identifies 409 ApiErrors", () => {
    const k1 = generateIdempotencyKey("order");
    const k2 = generateIdempotencyKey("order");
    expect(k1.startsWith("order-")).toBe(true);
    expect(k1.length).toBeGreaterThan(10);
    expect(k1).not.toBe(k2);

    expect(isConflictError(new ApiError("Stale version", 409))).toBe(true);
    expect(isConflictError(new ApiError("Not found", 404))).toBe(false);
    expect(isConflictError(new Error("Stale version"))).toBe(false);
  });
});
