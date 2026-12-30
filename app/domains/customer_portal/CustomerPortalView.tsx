import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { LogOut, Package, RefreshCw, SearchCheck, ShieldCheck } from "lucide-react";
import { customerPortalApi } from "~/core/api/domainApis";
import { APP_ROUTES, STORAGE_KEYS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CustomerOrder, CustomerUnlockedLookup, PortalBundle } from "~/core/schemas";
import { isSafeAssetUrl } from "~/core/tenant/tenantHost";
import { CustomerLookupsPanel } from "./CustomerLookupsPanel";
import { CustomerOrdersPanel } from "./CustomerOrdersPanel";
import { CustomerOtpCard } from "./CustomerOtpCard";
import { decodeJwtEmail, getHttpErrorStatus, resolveStorageContext } from "./validators";

type ActiveTab = "orders" | "lookups";

export function CustomerPortalView({
  initialPortal = null,
}: { initialPortal?: PortalBundle | null } = {}) {
  const { t } = useLocale();
  const [companySlug, setCompanySlug] = useState<string | undefined>(initialPortal?.company.slug);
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
        const status = getHttpErrorStatus(err);
        if ((status === 401 || status === 403) && keys && typeof window !== "undefined") {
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
      setSandboxHint(res.sandbox_otp_hint?.trim() || null);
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
      const resolvedEmail = res.email || trimmedEmail;
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(storageKey, res.customer_token);
        window.sessionStorage.setItem(emailStorageKey, resolvedEmail);
      }
      setCustomerToken(res.customer_token);
      setVerifiedEmail(resolvedEmail);
      setOtpCode("");
      await loadCustomerData(res.customer_token, companySlug, {
        storageKey,
        emailStorageKey,
      });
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
    void loadCustomerData(customerToken, companySlug, { storageKey, emailStorageKey });
  }

  const safeLogoUrl = isSafeAssetUrl(initialPortal?.ui_config.logo_url)
    ? initialPortal.ui_config.logo_url.trim()
    : null;

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-20 max-w-full overflow-x-clip border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            {safeLogoUrl ? (
              <img
                src={safeLogoUrl}
                alt={initialPortal?.ui_config.brand_name || t.myPortalTitle}
                data-testid="tenant-brand-logo"
                className="h-9 w-9 shrink-0 rounded-xl object-contain"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-stone-900">
                  {t.myPortalTitle}
                </h1>
                {companySlug && (
                  <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-600">
                    {companySlug}
                    {SUBDOMAINS.LOCALHOST_SUFFIX}
                  </span>
                )}
              </div>
              {customerToken && verifiedEmail ? (
                <p
                  data-testid="verified-customer-email"
                  className="truncate font-mono text-xs text-teal-800"
                >
                  {verifiedEmail}
                </p>
              ) : (
                <p className="text-xs text-stone-500">{t.myPortalSubtitle}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher />
            <Link
              to={APP_ROUTES.HOME}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              {t.backToPortal}
            </Link>
            {customerToken && (
              <>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={loadingData}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
                  {t.refresh}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.myPortalSignOut}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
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
          <CustomerOtpCard
            email={email}
            otpCode={otpCode}
            otpSent={otpSent}
            sandboxHint={sandboxHint}
            requestingOtp={requestingOtp}
            verifyingOtp={verifyingOtp}
            onEmailChange={setEmail}
            onOtpCodeChange={setOtpCode}
            onRequestOtp={handleRequestOtp}
            onVerifyOtp={handleVerifyOtp}
          />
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
              <CustomerOrdersPanel orders={orders} />
            ) : (
              <CustomerLookupsPanel lookups={lookups} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
