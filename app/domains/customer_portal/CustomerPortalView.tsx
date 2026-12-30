import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Container,
  Group,
  Stack,
  Tabs,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { Link } from "react-router";
import { LogOut, Package, RefreshCw, SearchCheck, ShieldCheck } from "lucide-react";
import { customerPortalApi } from "~/core/api/domainApis";
import { APP_ROUTES, SEO_DEFAULTS, STORAGE_KEYS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CustomerOrder, CustomerUnlockedLookup, PortalBundle } from "~/core/schemas";
import { resolveAssetUrl } from "~/core/tenant/tenantHost";
import { ThemeToggle } from "~/core/ui/ThemeToggle";
import { CustomerLookupsPanel } from "./CustomerLookupsPanel";
import { CustomerOrdersPanel } from "./CustomerOrdersPanel";
import { CustomerOtpCard } from "./CustomerOtpCard";
import { decodeJwtEmail, getHttpErrorStatus, resolveStorageContext } from "./validators";

type ActiveTab = "orders" | "lookups";

export function CustomerPortalView({
  initialPortal = null,
}: { initialPortal?: PortalBundle | null } = {}) {
  const { locale, t } = useLocale();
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

  const brandName =
    initialPortal?.ui_config.translations?.[locale]?.brand_name?.trim() ||
    initialPortal?.ui_config.brand_name;

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = brandName ? `${t.myPortalTitle} — ${brandName}` : t.myPortalTitle;
  }, [t.myPortalTitle, brandName, locale]);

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

  const safeLogoUrl = resolveAssetUrl(initialPortal?.ui_config.logo_url);
  const accent = initialPortal?.ui_config.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;

  return (
    <Box mih="100vh" className="max-w-full overflow-x-clip">
      <Box
        component="header"
        pos="sticky"
        top={0}
        className="max-w-full overflow-x-clip"
        style={{
          zIndex: 20,
          backgroundColor: "var(--mantine-color-body)",
          borderBottom: "1px solid var(--mantine-color-default-border)",
        }}
      >
        <Container size="lg" py="xs">
          <Group justify="space-between" gap="sm" wrap="wrap">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              {safeLogoUrl ? (
                <img
                  src={safeLogoUrl}
                  alt={brandName || t.myPortalTitle}
                  data-testid="tenant-brand-logo"
                  className="h-9 w-9 shrink-0 rounded-xl object-contain"
                />
              ) : (
                <ThemeIcon
                  size="lg"
                  radius="md"
                  style={{ backgroundColor: accent, color: "#ffffff" }}
                >
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </ThemeIcon>
              )}
              <div className="min-w-0">
                <Group gap="xs" wrap="wrap">
                  <Title order={1} size="h5" className="truncate">
                    {t.myPortalTitle}
                  </Title>
                  {companySlug && (
                    <Badge variant="light" color="gray" size="xs" ff="monospace">
                      {companySlug}
                      {SUBDOMAINS.LOCALHOST_SUFFIX}
                    </Badge>
                  )}
                </Group>
                {customerToken && verifiedEmail && (
                  <Text
                    size="xs"
                    ff="monospace"
                    c="teal"
                    truncate
                    data-testid="verified-customer-email"
                  >
                    {verifiedEmail}
                  </Text>
                )}
              </div>
            </Group>

            <Group gap={6} wrap="wrap">
              <ThemeToggle />
              <LanguageSwitcher />
              <Button component={Link} to={APP_ROUTES.HOME} variant="default" size="xs">
                {t.backToPortal}
              </Button>
              {customerToken && (
                <>
                  <Button
                    type="button"
                    variant="default"
                    size="xs"
                    onClick={handleRefresh}
                    disabled={loadingData}
                    leftSection={
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                    }
                  >
                    {t.refresh}
                  </Button>
                  <Button
                    type="button"
                    variant="filled"
                    color="dark"
                    size="xs"
                    onClick={handleSignOut}
                    leftSection={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    {t.myPortalSignOut}
                  </Button>
                </>
              )}
            </Group>
          </Group>
        </Container>
      </Box>

      <Container component="main" size="lg" py={{ base: "md", sm: "xl" }}>
        <Stack gap="lg">
          {error && (
            <Alert
              color="red"
              variant="light"
              radius="md"
              role="alert"
              data-testid="customer-portal-error"
            >
              <Text size="xs" fw={500}>
                {error}
              </Text>
            </Alert>
          )}

          {!customerToken ? (
            <CustomerOtpCard
              email={email}
              otpCode={otpCode}
              otpSent={otpSent}
              sandboxHint={sandboxHint}
              requestingOtp={requestingOtp}
              verifyingOtp={verifyingOtp}
              accent={accent}
              onEmailChange={setEmail}
              onOtpCodeChange={setOtpCode}
              onRequestOtp={handleRequestOtp}
              onVerifyOtp={handleVerifyOtp}
            />
          ) : (
            <Tabs
              value={activeTab}
              onChange={(val) => setActiveTab((val as ActiveTab) || "orders")}
            >
              <Tabs.List aria-label={t.myPortalTitle} mb="md">
                <Tabs.Tab
                  value="orders"
                  leftSection={<Package className="h-4 w-4" aria-hidden="true" />}
                  rightSection={
                    <Badge variant="light" color="gray" size="xs" ff="monospace">
                      {orders.length}
                    </Badge>
                  }
                >
                  {t.myPortalOrdersTab}
                </Tabs.Tab>
                <Tabs.Tab
                  value="lookups"
                  leftSection={<SearchCheck className="h-4 w-4" aria-hidden="true" />}
                  rightSection={
                    <Badge variant="light" color="gray" size="xs" ff="monospace">
                      {lookups.length}
                    </Badge>
                  }
                >
                  {t.myPortalLookupsTab}
                </Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel value="orders">
                <CustomerOrdersPanel orders={orders} />
              </Tabs.Panel>
              <Tabs.Panel value="lookups">
                <CustomerLookupsPanel lookups={lookups} />
              </Tabs.Panel>
            </Tabs>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
