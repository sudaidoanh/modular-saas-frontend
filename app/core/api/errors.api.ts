import { HTTP_ERROR_EVENT, REQUEST_ID_HEADER } from "../constants";

export interface ApiValidationFieldError {
  field: string;
  loc: string[];
  msg: string;
  type?: string;
}

export class ApiError extends Error {
  status: number;
  rawDetail?: unknown;
  fieldErrors: ApiValidationFieldError[];
  path?: string;
  readonly requestId?: string;

  constructor(
    message: string,
    status: number,
    extra?: {
      rawDetail?: unknown;
      fieldErrors?: ApiValidationFieldError[];
      path?: string;
      requestId?: string;
    }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.rawDetail = extra?.rawDetail;
    this.fieldErrors = extra?.fieldErrors ?? [];
    this.path = extra?.path;
    this.requestId = extra?.requestId;
  }
}

export function isConflictError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 409;
}

export function generateRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function generateIdempotencyKey(prefix = "idem"): string {
  return `${prefix}-${generateRequestId()}`;
}

export function extractBodyRequestId(raw: unknown): string | undefined {
  if (typeof raw !== "object" || raw === null || !("request_id" in raw)) {
    return undefined;
  }
  const value = (raw as { request_id: unknown }).request_id;
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function resolveResponseRequestId(headers: Headers, raw: unknown, fallback: string): string {
  return headers.get(REQUEST_ID_HEADER)?.trim() || extractBodyRequestId(raw) || fallback;
}

export function parseHttpErrorBody(
  raw: unknown,
  status: number
): {
  message: string;
  rawDetail: unknown;
  fieldErrors: ApiValidationFieldError[];
  requestId?: string;
} {
  const requestId = extractBodyRequestId(raw);
  const rawDetail =
    typeof raw === "object" && raw !== null && "detail" in raw
      ? (raw as { detail: unknown }).detail
      : undefined;

  if (Array.isArray(rawDetail)) {
    const fieldErrors: ApiValidationFieldError[] = rawDetail
      .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
      .map((rec) => {
        const loc = Array.isArray(rec.loc) ? rec.loc.map(String) : [];
        const parts = loc.filter((seg, idx) => !(idx === 0 && /^(body|query|path)$/.test(seg)));
        const nonNum = parts.filter((seg) => !/^\d+$/.test(seg));
        return {
          field: nonNum[nonNum.length - 1] ?? parts.join("."),
          loc,
          msg: typeof rec.msg === "string" ? rec.msg : String(rec.msg ?? ""),
          type: typeof rec.type === "string" ? rec.type : undefined,
        };
      });
    const summary = fieldErrors
      .map((e) => (e.field ? `${e.field}: ${e.msg}` : e.msg))
      .filter(Boolean)
      .join("; ");
    return { message: summary || `HTTP ${status}`, rawDetail, fieldErrors, requestId };
  }

  const message =
    typeof rawDetail === "string" && rawDetail.trim()
      ? rawDetail
      : rawDetail !== undefined && rawDetail !== null
        ? String(rawDetail)
        : `HTTP ${status}`;
  return { message, rawDetail, fieldErrors: [], requestId };
}

export function failHttpRequest(
  status: number,
  raw: unknown,
  path: string,
  opts: {
    token?: string | null;
    suppressGlobalError?: boolean;
    suppressAuthRedirect?: boolean;
    requestId?: string;
  }
): never {
  const parsed = parseHttpErrorBody(raw, status);
  const requestId = opts.requestId?.trim() || parsed.requestId;
  if (typeof window !== "undefined" && !opts.suppressGlobalError) {
    window.dispatchEvent(
      new CustomEvent(HTTP_ERROR_EVENT, {
        detail: {
          status,
          message: parsed.message,
          rawDetail: parsed.rawDetail,
          fieldErrors: parsed.fieldErrors,
          path,
          requestId,
          hasAuthToken: Boolean(opts.token),
          suppressAuthRedirect: Boolean(opts.suppressAuthRedirect),
        },
      })
    );
  }
  throw new ApiError(parsed.message, status, {
    rawDetail: parsed.rawDetail,
    fieldErrors: parsed.fieldErrors,
    path,
    requestId,
  });
}
