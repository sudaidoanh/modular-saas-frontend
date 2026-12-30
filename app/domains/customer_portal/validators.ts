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
