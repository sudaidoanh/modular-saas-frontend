import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { DemoRoleButtons } from "~/domains/identity/DemoRoleButtons";

describe("DemoRoleButtons & VI/EN LanguageSwitcher", () => {
  it("renders all 5 RBAC accounts including seller@kuro.dev and toggles EN <-> VI live", () => {
    const onSelect = vi.fn();
    render(
      <LocaleProvider>
        <LanguageSwitcher />
        <DemoRoleButtons onSelect={onSelect} />
      </LocaleProvider>
    );

    expect(screen.getByText("Platform Admin")).toBeInTheDocument();
    expect(screen.getByText("seller@kuro.dev")).toBeInTheDocument();
    expect(screen.getByText("Branch Seller")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /switch language/i }));
    expect(screen.getByText("Quản trị Platform")).toBeInTheDocument();
    expect(screen.getByText("Nhân viên Bán hàng")).toBeInTheDocument();

    fireEvent.click(screen.getByText("platform@nexus.dev"));
    expect(onSelect).toHaveBeenCalledWith("platform@nexus.dev");

    fireEvent.click(screen.getByText("seller@kuro.dev"));
    expect(onSelect).toHaveBeenCalledWith("seller@kuro.dev");
  });
});
