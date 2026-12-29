import { describe, expect, it } from "vitest";
import { detectHostModeFromHost, formatMoney } from "~/core/tenant/tenantHost";

describe("tenantHost subdomain resolution", () => {
  it("resolves root localhost to hub", () => {
    expect(detectHostModeFromHost("localhost:5173")).toEqual({ kind: "hub" });
    expect(detectHostModeFromHost("127.0.0.1:5173")).toEqual({ kind: "hub" });
  });

  it("resolves platform.localhost to platform operator console", () => {
    expect(detectHostModeFromHost("platform.localhost:5173")).toEqual({ kind: "platform" });
  });

  it("resolves company subdomains cleanly", () => {
    expect(detectHostModeFromHost("kuro-group.localhost:5173")).toEqual({
      kind: "company",
      slug: "kuro-group",
    });
    expect(detectHostModeFromHost("volt-labs.localhost")).toEqual({
      kind: "company",
      slug: "volt-labs",
    });
  });

  it("formats cents into USD currency", () => {
    expect(formatMoney(24500)).toBe("$245.00");
  });
});
