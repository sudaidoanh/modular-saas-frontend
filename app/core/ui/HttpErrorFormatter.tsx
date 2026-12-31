import type { ApiValidationFieldError as ValidationFieldError } from "~/core/api/errors.api";
import type { Locale, TranslationDictionary } from "~/core/i18n/types";

export type { ValidationFieldError };

export interface HttpErrorEventDetail {
  status: number;
  message: string;
  rawDetail?: unknown;
  fieldErrors: ValidationFieldError[];
  path?: string;
  requestId?: string;
  hasAuthToken: boolean;
  suppressAuthRedirect: boolean;
}

type DictKey = keyof TranslationDictionary;

const ERR_RULES: ReadonlyArray<readonly [RegExp, DictKey, boolean?]> = [
  [/(?:invalid|incorrect) (?:email or password|credentials)/i, "httpErrInvalidCredentials"],
  [
    /(?:invalid|expired) token|could not validate|not authenticated|unauthorized/i,
    "http401Message",
  ],
  [
    /insufficient permission|permission denied|forbidden|access denied|not allowed/i,
    "http403Message",
  ],
  [
    /stale record version|version conflict|modified by another|optimistic lock/i,
    "httpErrStaleVersion",
  ],
  [/insufficient stock|not enough stock|out of stock/i, "httpErrInsufficientStock"],
  [/period .* locked|locked period/i, "httpErrPeriodLocked"],
  [/invalid url|unsafe url/i, "httpValidationUrl"],
  [/already exists|duplicate/i, "httpErrAlreadyExists", true],
  [/^conflict$/i, "http409Message"],
  [/not found/i, "httpErrNotFound", true],
  [/validation error|unprocessable/i, "http422Message"],
  [/too many requests|rate limit/i, "http429Message"],
  [/internal server error/i, "http500Message"],
  [/^bad request$/i, "http400Message"],
];

const VI_CANNOT: Record<string, string> = {
  delete: "Không thể xóa",
  refund: "Không thể hoàn tiền",
  cancel: "Không thể hủy",
  update: "Không thể cập nhật",
  transfer: "Không thể điều chuyển",
};

const NUM_RULES: ReadonlyArray<readonly [string, RegExp, string, string]> = [
  ["string_too_short", /at least (\d+) char/i, "Minimum {n} characters", "Tối thiểu {n} ký tự"],
  ["string_too_long", /at most (\d+) char/i, "Maximum {n} characters", "Tối đa {n} ký tự"],
  ["greater_than_equal", /greater than or equal to (-?[\d.]+)/i, "Min {n}", "Tối thiểu {n}"],
  ["greater_than", /greater than (-?[\d.]+)/i, "Must exceed {n}", "Phải lớn hơn {n}"],
  ["less_than_equal", /less than or equal to (-?[\d.]+)/i, "Max {n}", "Tối đa {n}"],
];

const STATUS_FALLBACK: Record<number, DictKey> = {
  401: "http401Message",
  403: "http403Message",
  409: "http409Message",
  422: "http422Message",
  429: "http429Message",
};

export function localizeHttpErrorMessage(
  rawMessage: string,
  status: number,
  locale: Locale,
  t: TranslationDictionary
): string {
  const msg = (rawMessage || "").trim();
  if (!msg || /^HTTP \d+$/i.test(msg))
    return t[status >= 500 ? "http500Message" : (STATUS_FALLBACK[status] ?? "http400Message")];
  const perm = msg.match(/(?:missing|requires?)\s+permission[:\s]+([a-z0-9:_-]+)/i);
  if (perm) return locale === "vi" ? `Thiếu quyền truy cập: ${perm[1]}` : msg;
  for (const [re, key, viOnly] of ERR_RULES) {
    if (re.test(msg)) return viOnly && locale !== "vi" ? msg : t[key];
  }
  if (locale === "vi") {
    if (/^slug\b/i.test(msg)) return "Đường dẫn (slug) không hợp lệ hoặc đã được sử dụng.";
    const cannot = msg.match(/^cannot\s+(delete|refund|cancel|update|transfer)?\s*(.+)$/i);
    if (cannot) {
      const prefix = VI_CANNOT[cannot[1]?.toLowerCase() ?? ""] ?? "Không thể thực hiện";
      return `${prefix}: ${cannot[2].trim()}`;
    }
  }
  return msg;
}

export function localizeValidationError(
  err: ValidationFieldError,
  locale: Locale,
  t: TranslationDictionary
): string {
  const type = (err.type || "").toLowerCase();
  const raw = (err.msg || "").replace(/^value error,\s*/i, "").trim();
  if (type === "missing" || /field required/i.test(raw)) return t.httpValidationMissing;
  for (const [ruleType, re, enTpl, viTpl] of NUM_RULES) {
    const m = raw.match(re);
    if (type === ruleType || m) {
      if (!m?.[1])
        return ruleType.startsWith("string_") ? t.httpValidationInvalid : t.httpValidationNumber;
      return (locale === "vi" ? viTpl : enTpl).replace("{n}", m[1]);
    }
  }
  if (/int_parsing|float_parsing/.test(type) || /valid (?:integer|number)/i.test(raw))
    return t.httpValidationNumber;
  if (type.includes("email") || /valid email/i.test(raw)) return t.validationInvalidEmail;
  if (type.includes("url") || /(?:invalid|valid) url/i.test(raw)) return t.httpValidationUrl;
  if (!raw) return t.httpValidationInvalid;
  return locale === "vi" ? localizeHttpErrorMessage(raw, 422, locale, t) : raw;
}

function findFieldElement(field: string): HTMLElement | null {
  const norm = field.trim().toLowerCase();
  if (typeof document === "undefined" || !norm) return null;
  const bases = [norm, ...(norm.endsWith("_cents") ? [norm.slice(0, -6)] : [])];
  if (norm === "query_fee_cents") bases.push("fee");
  if (norm === "monthly_salary_cents") bases.push("salary");
  const candidates = new Set(bases.flatMap((v) => [v, v.replace(/_/g, "")]));
  for (const el of document.querySelectorAll<HTMLElement>("input, textarea, select")) {
    for (const attr of ["data-field", "name", "id", "aria-label"]) {
      const val = el.getAttribute(attr);
      if (!val) continue;
      const key = val.toLowerCase().replace(/[^a-z0-9_]/g, "");
      if (candidates.has(key) || candidates.has(key.replace(/_/g, ""))) return el;
    }
  }
  return null;
}

function clearFieldAttr(el: Element) {
  el.removeAttribute("data-msb-field-error");
  el.removeAttribute("aria-invalid");
}

let activeErrorCleanupController: AbortController | null = null;

export function highlightAndFocusValidationFields(
  fieldErrors: ValidationFieldError[],
  locale: Locale,
  t: TranslationDictionary
): number {
  if (typeof document === "undefined") return 0;
  activeErrorCleanupController?.abort();
  activeErrorCleanupController = new AbortController();
  const { signal } = activeErrorCleanupController;
  document.querySelectorAll("[data-msb-field-error='true']").forEach(clearFieldAttr);
  document.querySelectorAll("[data-msb-field-error-msg='true']").forEach((n) => n.remove());

  let first: HTMLElement | null = null;
  let matched = 0;
  for (const err of fieldErrors) {
    const el = findFieldElement(err.field);
    if (!el || el.getAttribute("data-msb-field-error") === "true") continue;
    matched += 1;
    first ??= el;
    el.setAttribute("aria-invalid", "true");
    el.setAttribute("data-msb-field-error", "true");
    const msgEl = document.createElement("p");
    msgEl.setAttribute("data-msb-field-error-msg", "true");
    msgEl.setAttribute("role", "alert");
    msgEl.className = "mt-1 text-xs font-medium text-red-600 dark:text-red-400";
    msgEl.textContent = localizeValidationError(err, locale, t);
    (el.closest(".mantine-InputWrapper-root") || el.parentElement)?.appendChild(msgEl);
    const clear = () => {
      clearFieldAttr(el);
      msgEl.remove();
    };
    el.addEventListener("input", clear, { once: true, signal });
    el.addEventListener("change", clear, { once: true, signal });
  }
  first?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  first?.focus?.();
  return matched;
}
