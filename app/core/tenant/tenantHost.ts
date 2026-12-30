import { SUBDOMAINS } from "../constants";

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
  if (typeof window === "undefined") {
    return { kind: "hub" };
  }
  return detectHostModeFromHost(window.location.hostname);
}

function getOriginParts(): { protocol: string; port: string } {
  if (typeof window === "undefined") {
    return { protocol: "http:", port: SUBDOMAINS.DEFAULT_PORT };
  }
  return {
    protocol: window.location.protocol,
    port: window.location.port ? `:${window.location.port}` : "",
  };
}

function appendHandoff(url: string, token: string | null): string {
  if (!token) return url;
  return `${url}${SUBDOMAINS.HANDOFF_PREFIX}${encodeURIComponent(token)}`;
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
    if (code >= 0x20 && code !== 0x7f) {
      cleaned += value[i];
    }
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
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(cents / 100);
}
