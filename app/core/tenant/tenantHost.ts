import { API_ENDPOINTS, CURATED_IMAGES, LOCALE_COOKIE_NAME, SUBDOMAINS } from "../constants";

export type HostMode = { kind: "hub" } | { kind: "platform" } | { kind: "company"; slug: string };

export function detectHostModeFromHost(hostHeader: string | null | undefined): HostMode {
  const raw = (hostHeader || "localhost").split(":")[0].trim().toLowerCase();
  if (raw === `${SUBDOMAINS.PLATFORM}${SUBDOMAINS.LOCALHOST_SUFFIX}`) {
    return { kind: "platform" };
  }
  if (raw.endsWith(SUBDOMAINS.LOCALHOST_SUFFIX)) {
    const slug = raw.slice(0, -SUBDOMAINS.LOCALHOST_SUFFIX.length);
    if (slug && slug !== "www" && !slug.includes(".")) {
      return { kind: "company", slug };
    }
  }
  return { kind: "hub" };
}

export function detectBrowserHostMode(): HostMode {
  return typeof window === "undefined"
    ? { kind: "hub" }
    : detectHostModeFromHost(window.location.hostname);
}

function getOriginParts(): { protocol: string; port: string } {
  if (typeof window === "undefined") return { protocol: "http:", port: SUBDOMAINS.DEFAULT_PORT };
  return {
    protocol: window.location.protocol,
    port: window.location.port ? `:${window.location.port}` : "",
  };
}

function appendHandoff(url: string, token: string | null): string {
  return token ? `${url}${SUBDOMAINS.HANDOFF_PREFIX}${encodeURIComponent(token)}` : url;
}

export function hubUrl(path = "/", token: string | null = null): string {
  const { protocol, port } = getOriginParts();
  return appendHandoff(`${protocol}//localhost${port}${path}`, token);
}

export function platformUrl(path = "/", token: string | null = null): string {
  const { protocol, port } = getOriginParts();
  return appendHandoff(
    `${protocol}//${SUBDOMAINS.PLATFORM}${SUBDOMAINS.LOCALHOST_SUFFIX}${port}${path}`,
    token
  );
}

export function companyPortalUrl(slug: string, path = "/", token: string | null = null): string {
  const { protocol, port } = getOriginParts();
  return appendHandoff(`${protocol}//${slug}${SUBDOMAINS.LOCALHOST_SUFFIX}${port}${path}`, token);
}

function stripControlChars(value: string): string {
  let cleaned = "";
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) cleaned += value[i];
  }
  return cleaned;
}

export function resolveRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const rawProto = request.headers.get("x-forwarded-proto");
  const candidateProto = rawProto
    ? stripControlChars(rawProto.split(",")[0]).trim().replace(/:+$/, "").toLowerCase()
    : "";
  const fallbackProto = url.protocol.replace(/:+$/, "").toLowerCase();
  const safeProto =
    candidateProto === "http" || candidateProto === "https"
      ? candidateProto
      : fallbackProto === "https"
        ? "https"
        : "http";

  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const candidateHost = rawHost ? stripControlChars(rawHost.split(",")[0]).trim() : "";
  const safeHost = candidateHost && !/[\s/@\\]/.test(candidateHost) ? candidateHost : url.host;
  return `${safeProto}://${safeHost}`;
}

export function formatMoney(cents: number, currency = "USD", locale = "en-US"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

const SAFE_LOCAL_IMAGE_RE = /^\/images\/[a-zA-Z0-9._/-]+$/;
const TOTE_HINT_RE = /tote|bag|leather/;
const DAC_HINT_RE = /dac|audio|amp/;
const HARDWARE_HINT_RE = /volt|key|mech|tech|electr|hardware|hw|desk|audio/;

function isValidHttpUrl(trimmed: string): boolean {
  const lower = trimmed.toLowerCase();
  if (!lower.startsWith("https://") && !lower.startsWith("http://")) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/** Allow local `/images/...` assets and `http(s)://` URLs; reject javascript:, data:, vbscript:, //evil.com. */
export function isSafeAssetUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || stripControlChars(trimmed) !== trimmed || trimmed.startsWith("//")) return false;
  if (trimmed.startsWith("/images/")) {
    return SAFE_LOCAL_IMAGE_RE.test(trimmed) && !trimmed.includes("..") && !trimmed.includes("//");
  }
  if (
    trimmed === API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO ||
    trimmed.startsWith(`${API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO}?`)
  ) {
    return !trimmed.includes("..") && !trimmed.includes("//") && !trimmed.includes("\\");
  }
  return isValidHttpUrl(trimmed);
}

/** Allow `#anchor`, single-slash `/path`, and `http(s)://` links; block javascript:, data:, vbscript:, //evil.com. */
export function isSafeHref(href: string | null | undefined): href is string {
  if (!href) return false;
  const trimmed = href.trim();
  if (!trimmed || stripControlChars(trimmed) !== trimmed || trimmed.startsWith("//")) return false;
  if (trimmed.startsWith("#")) return trimmed.length > 1;
  if (trimmed.startsWith("/")) return !trimmed.includes("\\");
  return isValidHttpUrl(trimmed);
}

/** Resolve a product's safe image URL or choose a curated SVG matching its SKU/category. */
export function resolveProductImage(
  imageUrl: string | null | undefined,
  sku?: string,
  categorySlug?: string | null
): string {
  if (isSafeAssetUrl(imageUrl)) return imageUrl.trim();
  const hint = `${sku || ""} ${categorySlug || ""}`.toLowerCase();
  if (TOTE_HINT_RE.test(hint)) return CURATED_IMAGES.PRODUCT_TOTE;
  if (DAC_HINT_RE.test(hint)) return CURATED_IMAGES.PRODUCT_DAC;
  if (HARDWARE_HINT_RE.test(hint)) return CURATED_IMAGES.PRODUCT_KEYBOARD;
  return CURATED_IMAGES.PRODUCT_COAT;
}

/** Resolve a blog post's safe cover URL or choose a curated editorial SVG. */
export function resolveBlogCoverImage(
  coverImageUrl: string | null | undefined,
  slug?: string,
  industry?: string
): string {
  if (isSafeAssetUrl(coverImageUrl)) return coverImageUrl.trim();
  const hint = `${slug || ""} ${industry || ""}`.toLowerCase();
  return HARDWARE_HINT_RE.test(hint) ? CURATED_IMAGES.BLOG_HARDWARE : CURATED_IMAGES.BLOG_RETAIL;
}

export function readLocaleFromRequest(request: Request): "en" | "vi" {
  const qLang = new URL(request.url).searchParams.get("lang")?.trim().toLowerCase();
  if (qLang === "vi" || qLang === "en") return qLang;
  for (const pair of (request.headers.get("cookie") || "").split(";")) {
    const [rawKey, ...rest] = pair.split("=");
    if (rawKey.trim() === LOCALE_COOKIE_NAME) {
      const val = rest.join("=").trim().toLowerCase();
      if (val === "vi" || val === "en") return val;
    }
  }
  const ranked = (request.headers.get("accept-language") || "")
    .toLowerCase()
    .split(",")
    .map((p) => {
      const [tag, q] = p.trim().split(";q=");
      return { tag: tag.trim(), q: q ? Number(q) : 1 };
    })
    .filter((x) => x.tag && Number.isFinite(x.q) && x.q > 0)
    .sort((a, b) => b.q - a.q);
  const match = ranked.find(
    ({ tag }) => tag === "vi" || tag.startsWith("vi-") || tag === "en" || tag.startsWith("en-")
  );
  return match && (match.tag === "vi" || match.tag.startsWith("vi-")) ? "vi" : "en";
}
