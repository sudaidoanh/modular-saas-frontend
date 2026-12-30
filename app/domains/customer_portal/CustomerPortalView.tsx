import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  LogOut,
  Mail,
  Package,
  RefreshCw,
  RotateCcw,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { customerPortalApi } from "~/core/api/domainApis";
import { APP_ROUTES, SEO_DEFAULTS, STORAGE_KEYS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CustomerOrder, CustomerUnlockedLookup } from "~/core/schemas";
import { detectBrowserHostMode, formatMoney } from "~/core/tenant/tenantHost";

type ActiveTab = "orders" | "lookups";

interface StorageContext {
  companySlug: string | undefined;
  storageKey: string;
  emailStorageKey: string;
}

function resolveStorageContext(): StorageContext {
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

function extractSandboxHint(payload: Record<string, unknown>): string | null {
  const candidateKeys = [
    "sandbox_code",
    "dev_code",
    "otp_hint",
    "sandbox_otp",
    "code",
    "hint",
  ] as const;
  for (const key of candidateKeys) {
    const value = payload[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return null;
}

function decodeJwtEmail(token: string): string | null {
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

function formatDateTime(iso: string | null | undefined): string {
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

function getBadgeStyle(status: string): string {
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

export function CustomerPortalView() {
  const { t } = useLocale();
  const [companySlug, setCompanySlug] = useState<string | undefined>(undefined);
  const [storageKey, setStorageKey] = useState<string>(
    `${STORAGE_KEYS.CUSTOMER_TOKEN_PREFIX}default`
  );
  const [emailStorageKey, setEmailStorageKey] = useState<string>(
    `${STORAGE_KEYS.CUSTOMER_TOKEN_PREFIX}default_email`
  );

  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState<string>("");

  const [email, setEmail] = useState<string>("");
  const [otpCode, setOtpCode] = useState<string>("");
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [sandboxHint, setSandboxHint] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("orders");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [lookups, setLookups] = useState<CustomerUnlockedLookup[]>([]);

  const [requestingOtp, setRequestingOtp] = useState<boolean>(false);
  const [verifyingOtp, setVerifyingOtp] = useState<boolean>(false);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const loadCustomerData = useCallback(
    async (
      token: string,
      slug?: string,
      keys?: { storageKey: string; emailStorageKey: string }
    ) => {
      setLoadingData(true);
      setError("");
      try {
        const [fetchedOrders, fetchedLookups] = await Promise.all([
          customerPortalApi.listOrders(token, slug),
          customerPortalApi.listLookups(token, slug),
        ]);
        setOrders(fetchedOrders);
        setLookups(fetchedLookups);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to load customer records";
        setError(message);
        if (keys && typeof window !== "undefined") {
          window.sessionStorage.removeItem(keys.storageKey);
          window.sessionStorage.removeItem(keys.emailStorageKey);
          setCustomerToken(null);
          setVerifiedEmail("");
        }
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    const ctx = resolveStorageContext();
    setCompanySlug(ctx.companySlug);
    setStorageKey(ctx.storageKey);
    setEmailStorageKey(ctx.emailStorageKey);

    if (typeof window === "undefined") return;
    const savedToken = window.sessionStorage.getItem(ctx.storageKey);
    if (!savedToken) return;

    const savedEmail =
      window.sessionStorage.getItem(ctx.emailStorageKey) || decodeJwtEmail(savedToken) || "";
    setCustomerToken(savedToken);
    setVerifiedEmail(savedEmail);
    void loadCustomerData(savedToken, ctx.companySlug, {
      storageKey: ctx.storageKey,
      emailStorageKey: ctx.emailStorageKey,
    });
  }, [loadCustomerData]);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return;

    setRequestingOtp(true);
    setError("");
    try {
      const res = await customerPortalApi.requestCode(trimmedEmail, companySlug);
      setOtpSent(true);
      setSandboxHint(extractSandboxHint(res));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send verification code");
    } finally {
      setRequestingOtp(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedCode = otpCode.trim();
    if (!trimmedEmail || !trimmedCode) return;

    setVerifyingOtp(true);
    setError("");
    try {
      const res = await customerPortalApi.verifyCode(trimmedEmail, trimmedCode, companySlug);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(storageKey, res.access_token);
        window.sessionStorage.setItem(emailStorageKey, res.customer_email || trimmedEmail);
      }
      setCustomerToken(res.access_token);
      setVerifiedEmail(res.customer_email || trimmedEmail);
      setOtpCode("");
      await loadCustomerData(res.access_token, companySlug);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid or expired verification code");
    } finally {
      setVerifyingOtp(false);
    }
  }

  function handleSignOut() {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(storageKey);
      window.sessionStorage.removeItem(emailStorageKey);
    }
    setCustomerToken(null);
    setVerifiedEmail("");
    setOrders([]);
    setLookups([]);
    setOtpSent(false);
    setOtpCode("");
    setSandboxHint(null);
    setError("");
  }

  function handleRefresh() {
    if (!customerToken) return;
    void loadCustomerData(customerToken, companySlug);
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-stone-900">
                  {t.myPortalTitle}
                </h1>
                {companySlug && (
                  <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-600">
                    {companySlug}.localhost
                  </span>
                )}
              </div>
              {customerToken && verifiedEmail ? (
                <p
                  data-testid="verified-customer-email"
                  className="font-mono text-xs text-teal-800"
                >
                  {verifiedEmail}
                </p>
              ) : (
                <p className="text-xs text-stone-500">{t.myPortalSubtitle}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <Link
              to={APP_ROUTES.HOME}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.backToPortal}
            </Link>
            {customerToken && (
              <>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={loadingData}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
                  {t.refresh}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.myPortalSignOut}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {error && (
          <div
            role="alert"
            data-testid="customer-portal-error"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        {!customerToken ? (
          <div className="mx-auto max-w-lg space-y-6">
            <section className="rounded-2xl border border-stone-200 bg-white p-7 shadow-xs">
              <div className="mb-5 space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-teal-800">
                  <Mail className="h-3 w-3" /> Step 1 · OTP
                </span>
                <h2 className="text-lg font-bold text-stone-900">{t.myPortalTitle}</h2>
                <p className="text-xs leading-relaxed text-stone-600">{t.myPortalSubtitle}</p>
              </div>

              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div>
                  <label
                    htmlFor="customer-portal-email"
                    className="mb-1.5 block text-xs font-semibold text-stone-700"
                  >
                    Email
                  </label>
                  <input
                    id="customer-portal-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="buyer@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={requestingOtp}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
                >
                  <Mail className="h-4 w-4" />
                  {t.myPortalRequestOtpBtn}
                </button>
              </form>

              {otpSent && (
                <div
                  data-testid="otp-requested-notice"
                  className="mt-5 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Verification code sent to <span className="font-mono">{email.trim()}</span>
                      </p>
                      <a
                        href={SEO_DEFAULTS.DEFAULT_MAILPIT_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-teal-800 underline hover:text-teal-900"
                      >
                        {t.mailpitInbox}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>

                  {sandboxHint && (
                    <div
                      data-testid="otp-sandbox-hint"
                      className="rounded-lg border border-emerald-300 bg-white px-3 py-2 font-mono text-xs text-stone-800"
                    >
                      Sandbox OTP: <strong className="text-teal-800">{sandboxHint}</strong>
                    </div>
                  )}
                </div>
              )}
            </section>

            {otpSent && (
              <section className="rounded-2xl border border-stone-200 bg-white p-7 shadow-xs">
                <div className="mb-4 space-y-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-stone-700">
                    <KeyRound className="h-3 w-3" /> Step 2 · 6-Digit Code
                  </span>
                  <h3 className="text-base font-bold text-stone-900">{t.myPortalVerifyBtn}</h3>
                </div>

                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <label
                      htmlFor="customer-portal-otp"
                      className="mb-1.5 block text-xs font-semibold text-stone-700"
                    >
                      6-Digit Verification Code
                    </label>
                    <input
                      id="customer-portal-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="123456"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-base tracking-[0.3em] text-stone-900 placeholder:tracking-normal placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={verifyingOtp}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {t.myPortalVerifyBtn}
                  </button>
                </form>
              </section>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div
              role="tablist"
              aria-label={t.myPortalTitle}
              className="flex flex-wrap gap-2 border-b border-stone-200 pb-3"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "orders"}
                onClick={() => setActiveTab("orders")}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  activeTab === "orders"
                    ? "bg-stone-900 text-white"
                    : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                }`}
              >
                <Package className="h-4 w-4" />
                {t.myPortalOrdersTab}
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    activeTab === "orders"
                      ? "bg-white/20 text-white"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {orders.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "lookups"}
                onClick={() => setActiveTab("lookups")}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  activeTab === "lookups"
                    ? "bg-stone-900 text-white"
                    : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                }`}
              >
                <SearchCheck className="h-4 w-4" />
                {t.myPortalLookupsTab}
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    activeTab === "lookups"
                      ? "bg-white/20 text-white"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {lookups.length}
                </span>
              </button>
            </div>

            {activeTab === "orders" ? (
              <section role="tabpanel" className="space-y-4">
                {orders.length === 0 ? (
                  <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
                    {t.ordersEmpty}
                  </div>
                ) : (
                  orders.map((order) => (
                    <article
                      key={order.id}
                      data-testid={`customer-order-${order.id}`}
                      className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-stone-900">
                              {order.order_number}
                            </span>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${getBadgeStyle(order.status)}`}
                            >
                              {order.status}
                            </span>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase ${getBadgeStyle(order.payment_status)}`}
                            >
                              {order.payment_status}
                            </span>
                          </div>
                          <p className="text-xs text-stone-500">
                            {t.branchLabel}:{" "}
                            <span className="font-medium text-stone-700">{order.branch_name}</span>{" "}
                            · {formatDateTime(order.created_at)}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-lg font-bold text-stone-900">
                            {formatMoney(order.total_cents, order.currency)}
                          </p>
                          {order.refunded_cents > 0 && (
                            <p className="font-mono text-xs font-medium text-amber-800">
                              {t.refundedLabel}: {formatMoney(order.refunded_cents, order.currency)}
                            </p>
                          )}
                        </div>
                      </div>

                      {order.items.length > 0 && (
                        <div className="mt-4 overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-stone-100 text-[11px] uppercase text-stone-500">
                                <th className="py-2 pr-3 font-medium">SKU</th>
                                <th className="py-2 pr-3 font-medium">Product</th>
                                <th className="py-2 pr-3 text-right font-medium">Qty</th>
                                <th className="py-2 text-right font-medium">Unit Price</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                              {order.items.map((item, idx) => (
                                <tr key={`${order.id}-${item.sku}-${idx}`}>
                                  <td className="py-2 pr-3 font-mono text-stone-600">{item.sku}</td>
                                  <td className="py-2 pr-3 font-medium text-stone-900">
                                    {item.product_name}
                                  </td>
                                  <td className="py-2 pr-3 text-right font-mono text-stone-700">
                                    {item.quantity}
                                  </td>
                                  <td className="py-2 text-right font-mono text-stone-900">
                                    {formatMoney(item.unit_price_cents, order.currency)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {order.refunds.length > 0 && (
                        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                            <RotateCcw className="h-3.5 w-3.5" />
                            {t.refundedLabel} ({order.refunds.length})
                          </p>
                          <ul className="space-y-1.5 text-xs text-amber-950">
                            {order.refunds.map((refund, idx) => (
                              <li
                                key={`${order.id}-refund-${idx}`}
                                className="flex flex-wrap items-center justify-between gap-2"
                              >
                                <span>
                                  <strong className="font-mono">
                                    {formatMoney(refund.amount_cents, order.currency)}
                                  </strong>{" "}
                                  — {refund.reason}
                                </span>
                                <span className="font-mono text-[11px] text-amber-800">
                                  {formatDateTime(refund.created_at)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </section>
            ) : (
              <section role="tabpanel" className="space-y-4">
                {lookups.length === 0 ? (
                  <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
                    No unlocked verification records for this email yet.
                  </div>
                ) : (
                  lookups.map((record) => (
                    <article
                      key={record.id}
                      data-testid={`customer-lookup-${record.id}`}
                      className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-stone-900">
                              {record.record_code}
                            </span>
                            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[11px] text-stone-700">
                              {record.category}
                            </span>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${getBadgeStyle(record.status_badge)}`}
                            >
                              {record.status_badge}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              {t.lookupUnlockedBadge}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-stone-900">
                            {record.subject_name}
                          </h3>
                          <p className="text-xs text-stone-600">{record.summary}</p>
                        </div>

                        <div className="text-right font-mono text-xs text-stone-500">
                          <p className="font-semibold text-stone-900">
                            {formatMoney(record.fee_cents)}
                          </p>
                          <p>{formatDateTime(record.unlocked_at || record.created_at)}</p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                          Verified Record Details
                        </p>
                        <pre className="overflow-x-auto rounded-xl bg-stone-900 p-4 font-mono text-xs text-emerald-300">
                          {JSON.stringify(record.details, null, 2)}
                        </pre>
                      </div>
                    </article>
                  ))
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
