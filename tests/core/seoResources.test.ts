import { afterEach, describe, expect, it, vi } from "vitest";
import { publicSeoApi } from "~/core/api/domainApis";
import type { SitemapData } from "~/core/schemas";
import { buildRobotsTxt, loader as robotsLoader } from "~/routes/robots[.]txt";
import { buildSitemapXml, escapeXml, loader as sitemapLoader } from "~/routes/sitemap[.]xml";

const MOCK_SITEMAP_DATA: SitemapData = {
  company_slug: "kuro-group",
  brand_name: "Kuro Commerce Group",
  updated_at: "2026-12-30T00:00:00Z",
  product_skus: [
    { sku: "KURO-TEE-01", updated_at: "2026-12-29T10:00:00Z" },
    { sku: "KURO-CAP'S", updated_at: "2026-12-30T01:00:00Z" },
  ],
  blog_slugs: [
    { slug: "autumn-launch", published_at: "2026-12-28T08:00:00Z" },
    { slug: "branch-guide-2026", published_at: "2026-12-29T12:00:00Z" },
  ],
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SEO resource routes (sitemap.xml & robots.txt)", () => {
  describe("escapeXml", () => {
    it("escapes all five XML special characters", () => {
      expect(escapeXml(`a&b<c>d"e'f`)).toBe("a&amp;b&lt;c&gt;d&quot;e&apos;f");
    });
  });

  describe("buildSitemapXml", () => {
    it("builds a valid urlset containing homepage, /products/:sku, and /blog/:slug", () => {
      const xml = buildSitemapXml("https://kuro-group.localhost/", MOCK_SITEMAP_DATA);

      expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
      expect(xml).toContain("</urlset>");
      expect(xml).toContain("<loc>https://kuro-group.localhost/</loc>");
      expect(xml).toContain("<lastmod>2026-12-30T00:00:00Z</lastmod>");
      expect(xml).toContain("<loc>https://kuro-group.localhost/products/KURO-TEE-01</loc>");
      expect(xml).toContain("<lastmod>2026-12-29T10:00:00Z</lastmod>");
      expect(xml).toContain("<loc>https://kuro-group.localhost/products/KURO-CAP&apos;S</loc>");
      expect(xml).toContain("<loc>https://kuro-group.localhost/blog/autumn-launch</loc>");
      expect(xml).toContain("<loc>https://kuro-group.localhost/blog/branch-guide-2026</loc>");
    });

    it("XML-escapes special characters in origin and timestamps", () => {
      const xml = buildSitemapXml(`https://kuro.localhost/?a=1&b="x"<y>'z'`, {
        company_slug: "kuro",
        brand_name: "Kuro",
        updated_at: "2026-12-30<script>",
        product_skus: [{ sku: "SKU'1&2", updated_at: '2026-12-30"test"' }],
        blog_slugs: [{ slug: "post's-title", published_at: "2026-12-30&more" }],
      });

      expect(xml).toContain("&amp;");
      expect(xml).toContain("&lt;");
      expect(xml).toContain("&gt;");
      expect(xml).toContain("&quot;");
      expect(xml).toContain("&apos;");
      expect(xml).not.toContain("<script>");
      expect(xml).not.toContain('b="x"');
    });

    it("returns a valid minimal urlset when sitemap data is null", () => {
      const xml = buildSitemapXml("http://localhost:5173", null);

      expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
      expect(xml).toContain("<loc>http://localhost:5173/</loc>");
      expect(xml).not.toContain("/products/");
      expect(xml).not.toContain("/blog/");
    });

    it("sitemap loader returns application/xml with company sitemap entries", async () => {
      const spy = vi.spyOn(publicSeoApi, "getSitemapData").mockResolvedValue(MOCK_SITEMAP_DATA);
      const request = new Request("http://kuro-group.localhost:5173/sitemap.xml", {
        headers: { host: "kuro-group.localhost:5173" },
      });

      const response = await sitemapLoader({
        request,
        params: {},
        context: {},
        url: new URL(request.url),
        pattern: "/sitemap.xml",
      });

      expect(spy).toHaveBeenCalledWith("kuro-group");
      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toBe("application/xml; charset=utf-8");
      const body = await response.text();
      expect(body).toContain("<loc>http://kuro-group.localhost:5173/products/KURO-TEE-01</loc>");
      expect(body).toContain("<loc>http://kuro-group.localhost:5173/blog/autumn-launch</loc>");
    });
  });

  describe("buildRobotsTxt", () => {
    it("disallows private routes and includes Sitemap URL", () => {
      const txt = buildRobotsTxt("https://kuro-group.localhost/");

      expect(txt).toContain("User-agent: *");
      expect(txt).toContain("Disallow: /admin");
      expect(txt).toContain("Disallow: /login");
      expect(txt).toContain("Disallow: /checkout");
      expect(txt).toContain("Disallow: /my-portal");
      expect(txt).toContain("Sitemap: https://kuro-group.localhost/sitemap.xml");
    });

    it("robots loader returns text/plain with resolved origin sitemap", async () => {
      const request = new Request("http://kuro-group.localhost:5173/robots.txt", {
        headers: {
          "x-forwarded-host": "kuro-group.localhost:5173",
          "x-forwarded-proto": "https",
        },
      });

      const response = await robotsLoader({
        request,
        params: {},
        context: {},
        url: new URL(request.url),
        pattern: "/robots.txt",
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
      const body = await response.text();
      expect(body).toContain("Disallow: /admin");
      expect(body).toContain("Disallow: /my-portal");
      expect(body).toContain("Sitemap: https://kuro-group.localhost:5173/sitemap.xml");
    });
  });
});
