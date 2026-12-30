import { STORAGE_KEYS } from "~/core/constants";
import { detectBrowserHostMode } from "~/core/tenant/tenantHost";

export interface CustomerStorageContext {
  companySlug: string | undefined;
  storageKey: string;
  emailStorageKey: string;
}

export function resolveStorageContext(): CustomerStorageContext {
  const mode = detectBrowserHostMode();
  const companySlug = mode.kind === "company" ? mode.slug : undefined;
  const slugKey = companySlug || "default";
  const storageKey = `${STORAGE_KEYS.CUSTOMER_TOKEN_PREFIX}${slugKey}`;
  return {
    companySlug,
    storageKey,
    emailStorageKey: `${storageKey}_email`,
  };
}

export function decodeJwtEmail(token: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(base64);
    const parsed: unknown = JSON.parse(decoded);
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    const candidate = record.customer_email ?? record.email ?? record.sub;
    return typeof candidate === "string" && candidate.includes("@") ? candidate : null;
  } catch {
    return null;
  }
}

export function getHttpErrorStatus(err: unknown): number | null {
  if (
    err instanceof Error &&
    err.name === "ApiError" &&
    "status" in err &&
    typeof (err as { status: unknown }).status === "number"
  ) {
    return (err as { status: number }).status;
  }
  return null;
}

export function formatCustomerDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getCustomerBadgeStyle(status: string): string {
  const normalized = status.toLowerCase();
  if (
    normalized === "paid" ||
    normalized === "succeeded" ||
    normalized === "delivered" ||
    normalized === "verified" ||
    normalized === "active"
  ) {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (
    normalized === "refunded" ||
    normalized === "partially_refunded" ||
    normalized === "pending_payment" ||
    normalized === "processing" ||
    normalized === "shipped"
  ) {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  if (normalized === "cancelled" || normalized === "failed") {
    return "bg-rose-50 text-rose-800 border-rose-200";
  }
  return "bg-stone-100 text-stone-700 border-stone-200";
}
