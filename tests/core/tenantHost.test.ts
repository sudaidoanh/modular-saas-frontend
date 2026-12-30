import { afterEach, describe, expect, it, vi } from "vitest";
import {
  detectHostModeFromHost,
  formatMoney,
  isSafeAssetUrl,
  isSafeHref,
  resolveAssetUrl,
  resolveBlogCoverImage,
  resolveProductImage,
} from "~/core/tenant/tenantHost";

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

  it("validates safe asset URLs and rejects javascript:, data:, vbscript:, and protocol-relative URLs", () => {
    expect(isSafeAssetUrl("/images/product-coat.svg")).toBe(true);
    expect(isSafeAssetUrl("https://cdn.example.com/item.png")).toBe(true);
    expect(isSafeAssetUrl("http://localhost:8000/img.jpg")).toBe(true);
    expect(isSafeAssetUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeAssetUrl("data:image/svg+xml,<svg/>")).toBe(false);
    expect(isSafeAssetUrl("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeAssetUrl("//evil.com/x.png")).toBe(false);
    expect(isSafeAssetUrl("/images/../etc/passwd")).toBe(false);
    expect(isSafeAssetUrl("")).toBe(false);
  });

  it("sanitizes navigation hrefs and selects curated local SVG fallbacks", () => {
    expect(isSafeHref("#catalog")).toBe(true);
    expect(isSafeHref("/products/KURO-01")).toBe(true);
    expect(isSafeHref("https://example.com/about")).toBe(true);
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("data:text/html,<script>1</script>")).toBe(false);
    expect(isSafeHref("//evil.example.com/phish")).toBe(false);

    expect(resolveProductImage("/images/product-tote.svg", "ANY")).toBe("/images/product-tote.svg");
    expect(resolveProductImage("", "VOLT-KB-01", "electronics")).toBe(
      "/images/product-keyboard.svg"
    );
    expect(resolveProductImage(null, "VOLT-DAC-01", "audio")).toBe("/images/product-dac.svg");
    expect(resolveProductImage(undefined, "KURO-TOTE-01", "bags")).toBe("/images/product-tote.svg");
    expect(resolveProductImage("javascript:alert(1)", "KURO-COAT-01", "apparel")).toBe(
      "/images/product-coat.svg"
    );

    expect(resolveBlogCoverImage("", "volt-hardware-launch", "electronics")).toBe(
      "/images/blog-hardware.svg"
    );
    expect(resolveBlogCoverImage(null, "autumn-lookbook", "fashion")).toBe(
      "/images/blog-retail.svg"
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("resolves uploaded /api/... logo URLs identically on SSR and client without INTERNAL_API_BASE or 127.0.0.1", () => {
    expect(resolveAssetUrl("/images/logo-kuro.svg")).toBe("/images/logo-kuro.svg");
    expect(resolveAssetUrl("https://cdn.example.com/logo.png")).toBe(
      "https://cdn.example.com/logo.png"
    );
    expect(resolveAssetUrl("javascript:alert(1)")).toBeNull();
    expect(resolveAssetUrl("")).toBeNull();

    const prevInternal = process.env.INTERNAL_API_BASE;
    process.env.INTERNAL_API_BASE = "http://backend:8000";
    try {
      const clientResolved = resolveAssetUrl("/api/public/workspace/logo?company=kuro-group");
      vi.stubGlobal("window", undefined);
      const ssrResolved = resolveAssetUrl("/api/public/workspace/logo?company=kuro-group");

      expect(clientResolved).toBe(
        "http://localhost:8000/api/public/workspace/logo?company=kuro-group"
      );
      expect(ssrResolved).toBe(clientResolved);
      expect(ssrResolved).not.toContain("backend:8000");
      expect(ssrResolved).not.toContain("127.0.0.1");
    } finally {
      if (prevInternal === undefined) {
        delete process.env.INTERNAL_API_BASE;
      } else {
        process.env.INTERNAL_API_BASE = prevInternal;
      }
    }
  });
});
