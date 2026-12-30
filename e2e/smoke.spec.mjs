import process from "node:process";
import { expect, test } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://localhost:5173";
const COMPANY_SLUG = process.env.E2E_COMPANY_SLUG || "kuro-group";
const DEMO_OWNER_EMAIL = process.env.E2E_OWNER_EMAIL || "owner@kuro.dev";
const DEMO_OWNER_PASSWORD = process.env.E2E_OWNER_PASSWORD || "DemoPass123!";

/**
 * Build a URL for either the platform hub or a tenant subdomain (RFC 6761 *.localhost).
 * @param {string} baseUrl
 * @param {string | null} subdomain
 * @param {string} pathname
 */
function buildUrl(baseUrl, subdomain, pathname = "/") {
  const url = new URL(baseUrl);
  if (subdomain && !url.hostname.startsWith(`${subdomain}.`)) {
    url.hostname = `${subdomain}.${url.hostname}`;
  }
  url.pathname = pathname;
  url.search = "";
  url.hash = "";
  return url.toString();
}

test.describe("Modular SaaS Multi-Subdomain E2E Smoke Suite", () => {
  test("1. Platform Hub loads company directory & subscription plan packages", async ({ page }) => {
    await page.goto(buildUrl(BASE_URL, null, "/"), { waitUntil: "networkidle" });

    await expect(page).toHaveTitle(/Modular Enterprise SaaS/i);

    // Company directory lists seeded tenant subdomains (e.g. kuro-group.localhost)
    await expect(page.getByText(`${COMPANY_SLUG}.localhost`, { exact: false })).toBeVisible();

    // Subscription plan packages display monthly pricing & 1% GMV commission metadata
    await expect(page.getByText(/\/mo/i).first()).toBeVisible();
    await expect(page.getByText(/max_branches=/i).first()).toBeVisible();
  });

  test("2. Company Portal emits dynamic SSR <title> and theme-color meta tag", async ({
    page,
    request,
  }) => {
    const portalUrl = buildUrl(BASE_URL, COMPANY_SLUG, "/");

    // Verify SSR HTML response directly before hydration
    const ssrRes = await request.get(portalUrl);
    expect(ssrRes.status()).toBe(200);
    const ssrHtml = await ssrRes.text();
    expect(ssrHtml).toMatch(/<title>[^<]+<\/title>/i);
    expect(ssrHtml).toMatch(/<meta[^>]+name=["']theme-color["'][^>]*>/i);

    await page.goto(portalUrl, { waitUntil: "networkidle" });
    const title = await page.title();
    expect(title.trim().length).toBeGreaterThan(0);

    const themeColor = await page.locator('meta[name="theme-color"]').getAttribute("content");
    expect(themeColor).toMatch(/^#[0-9a-fA-F]{3,8}$/);
  });

  test("3. /sitemap.xml exposes /products/ & /blog/ URLs and /robots.txt disallows private routes", async ({
    request,
  }) => {
    const sitemapRes = await request.get(buildUrl(BASE_URL, COMPANY_SLUG, "/sitemap.xml"));
    expect(sitemapRes.status()).toBe(200);
    expect(sitemapRes.headers()["content-type"] || "").toContain("xml");

    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("<urlset");
    expect(sitemapXml).toContain("/products/");
    expect(sitemapXml).toContain("/blog/");

    const robotsRes = await request.get(buildUrl(BASE_URL, COMPANY_SLUG, "/robots.txt"));
    expect(robotsRes.status()).toBe(200);

    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("Disallow: /admin");
    expect(robotsTxt).toContain("Disallow: /my-portal");
  });

  test("4. Product detail (/products/:sku) & Blog detail (/blog/:slug) emit JSON-LD structured data", async ({
    page,
    request,
  }) => {
    const sitemapRes = await request.get(buildUrl(BASE_URL, COMPANY_SLUG, "/sitemap.xml"));
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();

    const productMatch = sitemapXml.match(/<loc>([^<]+\/products\/[^<]+)<\/loc>/);
    const blogMatch = sitemapXml.match(/<loc>([^<]+\/blog\/[^<]+)<\/loc>/);
    expect(productMatch, "Expected at least one /products/:sku URL in sitemap.xml").toBeTruthy();
    expect(blogMatch, "Expected at least one /blog/:slug URL in sitemap.xml").toBeTruthy();

    // Product detail JSON-LD (@type: Product)
    await page.goto(productMatch[1], { waitUntil: "networkidle" });
    const productLdRaw = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    expect(productLdRaw).toBeTruthy();
    const productLd = JSON.parse(productLdRaw || "{}");
    expect(productLd["@context"]).toBe("https://schema.org");
    expect(productLd["@type"]).toBe("Product");

    // Blog detail JSON-LD (@type: Article)
    await page.goto(blogMatch[1], { waitUntil: "networkidle" });
    const blogLdRaw = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    expect(blogLdRaw).toBeTruthy();
    const blogLd = JSON.parse(blogLdRaw || "{}");
    expect(blogLd["@context"]).toBe("https://schema.org");
    expect(blogLd["@type"]).toBe("Article");
  });

  test("5. /my-portal renders customer OTP request flow and emits noindex, nofollow", async ({
    page,
  }) => {
    await page.goto(buildUrl(BASE_URL, COMPANY_SLUG, "/my-portal"), { waitUntil: "networkidle" });

    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robotsMeta).toMatch(/noindex/i);
    expect(robotsMeta).toMatch(/nofollow/i);

    await expect(page.locator('input[type="email"]').first()).toBeVisible();
    await expect(page.locator('button[type="submit"]').first()).toBeVisible();
  });

  test("6. /admin login as owner@kuro.dev and navigate to audit, inventory, and accounting", async ({
    page,
  }) => {
    await page.goto(buildUrl(BASE_URL, COMPANY_SLUG, "/admin"), { waitUntil: "networkidle" });

    await page.locator('input[type="email"]').fill(DEMO_OWNER_EMAIL);
    await page.locator('input[type="password"]').fill(DEMO_OWNER_PASSWORD);
    await page.locator('button[type="submit"]').click();

    // Wait for authenticated AdminShell sidebar navigation
    await expect(page.locator('a[href="/admin/audit"]')).toBeVisible();

    await page.locator('a[href="/admin/audit"]').click();
    await expect(page).toHaveURL(/\/admin\/audit$/);
    await expect(page.locator("main")).toBeVisible();

    await page.locator('a[href="/admin/inventory"]').click();
    await expect(page).toHaveURL(/\/admin\/inventory$/);
    await expect(page.locator("main")).toBeVisible();

    await page.locator('a[href="/admin/accounting"]').click();
    await expect(page).toHaveURL(/\/admin\/accounting$/);
    await expect(page.locator("main")).toBeVisible();
  });
});
