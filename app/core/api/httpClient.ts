import type { z } from "zod";
import { REQUEST_ID_HEADER, STORAGE_KEYS } from "../constants";
import { detectBrowserHostMode } from "../tenant/tenantHost";
import {
  ApiError,
  failHttpRequest,
  generateIdempotencyKey,
  generateRequestId,
  isConflictError,
  resolveResponseRequestId,
  type ApiValidationFieldError,
} from "./errors.api";

export { ApiError, generateIdempotencyKey, isConflictError, type ApiValidationFieldError };

export function getApiBase(): string {
  if (typeof window === "undefined") {
    return process.env.INTERNAL_API_BASE || process.env.VITE_API_BASE || "http://127.0.0.1:8000";
  }
  return import.meta.env.VITE_API_BASE || "http://localhost:8000";
}

export interface ApiRequestOptions<T> extends RequestInit {
  token?: string | null;
  companySlug?: string;
  idempotencyKey?: string;
  schema?: z.ZodType<T, z.ZodTypeDef, unknown>;
  suppressGlobalError?: boolean;
  suppressAuthRedirect?: boolean;
}

export interface RawRequestOptions {
  token?: string | null;
  companySlug?: string;
  suppressGlobalError?: boolean;
  suppressAuthRedirect?: boolean;
}

export function buildQueryString(query: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  return search.toString() ? `?${search.toString()}` : "";
}

function getBrowserLocale(): string | null {
  if (typeof window === "undefined") return null;
  const htmlLang = typeof document !== "undefined" ? document.documentElement.lang.trim() : "";
  if (htmlLang) return htmlLang;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.LOCALE)?.trim() || null;
  } catch {
    return null;
  }
}

function resolveSlug(companySlug?: string): string | undefined {
  if (companySlug) return companySlug;
  const mode = detectBrowserHostMode();
  return mode.kind === "company" ? mode.slug : undefined;
}

/** Execute an HTTP request and return parsed data, response headers, and resolved requestId. */
export async function httpRequestWithResponse<T>(
  path: string,
  options: ApiRequestOptions<T> = {}
): Promise<{ data: T; headers: Headers; requestId: string }> {
  const {
    token,
    companySlug,
    idempotencyKey,
    schema,
    suppressGlobalError,
    suppressAuthRedirect,
    headers: rawHeaders,
    ...rest
  } = options;
  const headers = new Headers(rawHeaders || {});
  const clientRequestId = headers.get(REQUEST_ID_HEADER)?.trim() || generateRequestId();
  headers.set(REQUEST_ID_HEADER, clientRequestId);

  if (!(rest.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (idempotencyKey?.trim()) headers.set("Idempotency-Key", idempotencyKey.trim());
  const resolvedSlug = resolveSlug(companySlug);
  if (resolvedSlug && !headers.has("X-Company-Slug")) headers.set("X-Company-Slug", resolvedSlug);
  const browserLocale = getBrowserLocale();
  if (browserLocale && !headers.has("Accept-Language")) {
    headers.set("Accept-Language", browserLocale);
  }

  const res = await fetch(`${getApiBase()}${path}`, { ...rest, headers });
  if (res.status === 204) {
    const requestId = resolveResponseRequestId(res.headers, undefined, clientRequestId);
    return { data: undefined as T, headers: res.headers, requestId };
  }

  const contentType = res.headers.get("content-type") || "";
  const raw = contentType.includes("application/json") ? await res.json() : await res.text();
  const requestId = resolveResponseRequestId(res.headers, raw, clientRequestId);
  if (!res.ok) {
    failHttpRequest(res.status, raw, path, {
      token,
      suppressGlobalError,
      suppressAuthRedirect,
      requestId,
    });
  }

  const data = schema ? schema.parse(raw) : (raw as T);
  return { data, headers: res.headers, requestId };
}

export async function httpRequest<T>(path: string, options: ApiRequestOptions<T> = {}): Promise<T> {
  const { data } = await httpRequestWithResponse(path, options);
  return data;
}

export function parseTotalCountHeader(headers: Headers, fallback: number): number {
  const totalHeader = headers.get("X-Total-Count");
  const parsedTotal =
    totalHeader !== null && totalHeader.trim() !== "" ? Number(totalHeader) : Number.NaN;
  return Number.isFinite(parsedTotal) && parsedTotal >= 0 ? parsedTotal : fallback;
}

export async function httpRequestPaged<T>(
  endpoint: string,
  token: string | null | undefined,
  query: Record<string, string | number | undefined>,
  listSchema: z.ZodType<T[], z.ZodTypeDef, unknown>,
  companySlug?: string
): Promise<{ items: T[]; total: number }> {
  const qs = buildQueryString(query);
  const { data: items, headers } = await httpRequestWithResponse(`${endpoint}${qs}`, {
    token,
    companySlug,
    schema: listSchema,
  });
  return { items, total: parseTotalCountHeader(headers, items.length) };
}

async function httpRequestRaw(path: string, options: RawRequestOptions = {}): Promise<Response> {
  const clientRequestId = generateRequestId();
  const headers: Record<string, string> = { [REQUEST_ID_HEADER]: clientRequestId };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const resolvedSlug = resolveSlug(options.companySlug);
  if (resolvedSlug) headers["X-Company-Slug"] = resolvedSlug;
  const browserLocale = getBrowserLocale();
  if (browserLocale) headers["Accept-Language"] = browserLocale;

  const res = await fetch(`${getApiBase()}${path}`, { headers });
  if (!res.ok) {
    let raw: unknown;
    try {
      raw = JSON.parse(await res.text());
    } catch {
      // Fallback to HTTP status when response body is not JSON
    }
    const requestId = resolveResponseRequestId(res.headers, raw, clientRequestId);
    failHttpRequest(res.status, raw, path, { ...options, requestId });
  }
  return res;
}

export async function httpRequestText(path: string, options?: RawRequestOptions): Promise<string> {
  return (await httpRequestRaw(path, options)).text();
}

export async function httpRequestBlob(path: string, options?: RawRequestOptions): Promise<Blob> {
  return (await httpRequestRaw(path, options)).blob();
}
