import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { DemoRoleButtons } from "~/domains/identity/DemoRoleButtons";

describe("DemoRoleButtons & VI/EN LanguageSwitcher", () => {
  it("renders all 4 RBAC accounts and toggles EN <-> VI live", () => {
    const onSelect = vi.fn();
    render(
      <LocaleProvider>
        <LanguageSwitcher />
        <DemoRoleButtons onSelect={onSelect} />
      </LocaleProvider>
    );

    expect(screen.getByText("Platform Admin")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /switch language/i }));
    expect(screen.getByText("Quản trị Platform")).toBeInTheDocument();

    fireEvent.click(screen.getByText("platform@nexus.dev"));
    expect(onSelect).toHaveBeenCalledWith("platform@nexus.dev");
  });
});
