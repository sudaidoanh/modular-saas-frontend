import type { z } from "zod";
import { detectBrowserHostMode } from "../tenant/tenantHost";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isConflictError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 409;
}

export function generateIdempotencyKey(prefix = "idem"): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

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
}

export interface RawRequestOptions {
  token?: string | null;
  companySlug?: string;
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

/** Execute an HTTP request and return both parsed data and response headers. */
export async function httpRequestWithResponse<T>(
  path: string,
  options: ApiRequestOptions<T> = {}
): Promise<{ data: T; headers: Headers }> {
  const { token, companySlug, idempotencyKey, schema, headers: rawHeaders, ...rest } = options;
  const headers = new Headers(rawHeaders || {});

  if (!(rest.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (idempotencyKey && idempotencyKey.trim()) {
    headers.set("Idempotency-Key", idempotencyKey.trim());
  }

  const mode = detectBrowserHostMode();
  const resolvedSlug = companySlug || (mode.kind === "company" ? mode.slug : undefined);
  if (resolvedSlug && !headers.has("X-Company-Slug")) {
    headers.set("X-Company-Slug", resolvedSlug);
  }

  const res = await fetch(`${getApiBase()}${path}`, {
    ...rest,
    headers,
  });

  if (res.status === 204) {
    return { data: undefined as T, headers: res.headers };
  }

  const contentType = res.headers.get("content-type") || "";
  const raw = contentType.includes("application/json") ? await res.json() : await res.text();
  if (!res.ok) {
    const msg =
      typeof raw === "object" && raw && "detail" in raw
        ? String((raw as { detail: unknown }).detail)
        : `HTTP ${res.status}`;
    throw new ApiError(msg, res.status);
  }

  const data = schema ? schema.parse(raw) : (raw as T);
  return { data, headers: res.headers };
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
  const headers: Record<string, string> = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const mode = detectBrowserHostMode();
  const resolvedSlug = options.companySlug || (mode.kind === "company" ? mode.slug : undefined);
  if (resolvedSlug) {
    headers["X-Company-Slug"] = resolvedSlug;
  }

  const res = await fetch(`${getApiBase()}${path}`, { headers });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const text = await res.text();
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed === "object" && parsed && "detail" in parsed && parsed.detail) {
        msg = String((parsed as { detail: unknown }).detail);
      }
    } catch {
      // Fallback to HTTP status when response body is not JSON
    }
    throw new ApiError(msg, res.status);
  }
  return res;
}

export async function httpRequestText(
  path: string,
  options: RawRequestOptions = {}
): Promise<string> {
  const res = await httpRequestRaw(path, options);
  return res.text();
}

export async function httpRequestBlob(
  path: string,
  options: RawRequestOptions = {}
): Promise<Blob> {
  const res = await httpRequestRaw(path, options);
  return res.blob();
}
