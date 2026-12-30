import { z } from "zod";
import { detectBrowserHostMode } from "../tenant/tenantHost";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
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
  schema?: z.ZodType<T, z.ZodTypeDef, unknown>;
}

/** Execute an HTTP request and return both parsed data and response headers. */
export async function httpRequestWithResponse<T>(
  path: string,
  options: ApiRequestOptions<T> = {}
): Promise<{ data: T; headers: Headers }> {
  const { token, companySlug, schema, headers: rawHeaders, ...rest } = options;
  const headers = new Headers(rawHeaders || {});

  if (!(rest.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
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
