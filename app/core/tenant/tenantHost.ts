import { API_ENDPOINTS, CURATED_IMAGES, LOCALE_COOKIE_NAME, SUBDOMAINS } from "../constants";

export type HostMode = { kind: "hub" } | { kind: "platform" } | { kind: "company"; slug: string };

export function detectHostModeFromHost(hostHeader: string | null | undefined): HostMode {
  const raw = (hostHeader || "localhost").split(":")[0].trim().toLowerCase();
  const suffix = SUBDOMAINS.LOCALHOST_SUFFIX;
  if (raw === `${SUBDOMAINS.PLATFORM}${suffix}`) return { kind: "platform" };
  if (raw.endsWith(suffix)) {
    const slug = raw.slice(0, -suffix.length);
    if (slug && slug !== "www" && !slug.includes(".")) return { kind: "company", slug };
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
  const { protocol, port } = window.location;
  return { protocol, port: port ? `:${port}` : "" };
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
  const cProto = rawProto
    ? stripControlChars(rawProto.split(",")[0]).trim().replace(/:+$/, "").toLowerCase()
    : "";
  const safeProto =
    cProto === "http" || cProto === "https" ? cProto : url.protocol === "https:" ? "https" : "http";
  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const cHost = rawHost ? stripControlChars(rawHost.split(",")[0]).trim() : "";
  return `${safeProto}://${cHost && !/[\s/@\\]/.test(cHost) ? cHost : url.host}`;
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

/** Allow local `/images/...`, logo API path, and `http(s)://` URLs. */
export function isSafeAssetUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || stripControlChars(trimmed) !== trimmed || trimmed.startsWith("//")) return false;
  if (trimmed.startsWith("/images/")) {
    return SAFE_LOCAL_IMAGE_RE.test(trimmed) && !trimmed.includes("..") && !trimmed.includes("//");
  }
  const logoEp = API_ENDPOINTS.PUBLIC_WORKSPACE_LOGO;
  if (trimmed === logoEp || trimmed.startsWith(`${logoEp}?`)) {
    return !trimmed.includes("..") && !trimmed.includes("//") && !trimmed.includes("\\");
  }
  return isValidHttpUrl(trimmed);
}

/** Resolve safe asset URL, prefixing `/api/...` paths with the backend API origin. */
export function resolveAssetUrl(url: string | null | undefined): string | null {
  if (!isSafeAssetUrl(url)) return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith("/api/")) return trimmed;
  const base =
    typeof window === "undefined"
      ? process.env.INTERNAL_API_BASE || process.env.VITE_API_BASE || "http://127.0.0.1:8000"
      : import.meta.env.VITE_API_BASE || "http://localhost:8000";
  return `${base.replace(/\/+$/, "")}${trimmed}`;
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

export function resolveProductImage(
  imageUrl: string | null | undefined,
  sku?: string,
  categorySlug?: string | null
): string {
  const safe = resolveAssetUrl(imageUrl);
  if (safe) return safe;
  const hint = `${sku || ""} ${categorySlug || ""}`.toLowerCase();
  if (TOTE_HINT_RE.test(hint)) return CURATED_IMAGES.PRODUCT_TOTE;
  if (DAC_HINT_RE.test(hint)) return CURATED_IMAGES.PRODUCT_DAC;
  if (HARDWARE_HINT_RE.test(hint)) return CURATED_IMAGES.PRODUCT_KEYBOARD;
  return CURATED_IMAGES.PRODUCT_COAT;
}

export function resolveBlogCoverImage(
  coverImageUrl: string | null | undefined,
  slug?: string,
  industry?: string
): string {
  const safe = resolveAssetUrl(coverImageUrl);
  if (safe) return safe;
  return HARDWARE_HINT_RE.test(`${slug || ""} ${industry || ""}`.toLowerCase())
    ? CURATED_IMAGES.BLOG_HARDWARE
    : CURATED_IMAGES.BLOG_RETAIL;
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
  const match = ranked.find(({ tag }) => /^(?:vi|en)(?:-|$)/.test(tag));
  return match && match.tag.startsWith("vi") ? "vi" : "en";
}
