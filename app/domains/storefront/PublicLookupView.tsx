import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useNavigate } from "react-router";
import { Lock, Mail, Search, SearchCheck } from "lucide-react";
import { lookupApi, portalApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  APP_ROUTES,
  MODULE_KEYS,
  PAGINATION,
  PAGINATION_LIMITS,
  SEO_DEFAULTS,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { LookupPreview, PortalBundle } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { StatusBadge } from "~/core/ui/StatusBadge";
import { TenantPublicShell } from "./TenantPublicShell";

export interface PublicLookupViewProps {
  initialPortal: PortalBundle | null;
  initialRecords: LookupPreview[];
  initialTotal: number;
  initialQuery?: string;
  initialCategory?: string;
  initialPage?: number;
  initialPageSize?: number;
}

export function PublicLookupView({
  initialPortal,
  initialRecords,
  initialTotal,
  initialQuery = "",
  initialCategory = "",
  initialPage = 1,
  initialPageSize = PAGINATION.STOREFRONT_PRODUCTS_PAGE_SIZE,
}: PublicLookupViewProps) {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const navigate = useNavigate();

  const [portal, setPortal] = useState(initialPortal);
  const [records, setRecords] = useState(initialRecords);
  const [total, setTotal] = useState(initialTotal);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [requesterEmail, setRequesterEmail] = useState(user?.email || "");
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [loading, setLoading] = useState(false);
  const [busyCode, setBusyCode] = useState("");
  const [error, setError] = useState("");

  const companySlug = portal?.company.slug || initialPortal?.company.slug;
  const mountedRef = useRef(false);
  const loadedLocaleRef = useRef<string>(locale);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!companySlug) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    lookupApi
      .listPublicPaginated(companySlug, {
        q: searchQuery.trim() || undefined,
        category: category || undefined,
        lang: locale,
        page,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setRecords(res.items);
          setTotal(res.total);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Load failed");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companySlug, searchQuery, category, locale, page, pageSize]);

  useEffect(() => {
    if (loadedLocaleRef.current === locale || !companySlug) return;
    loadedLocaleRef.current = locale;
    let cancelled = false;
    portalApi
      .publicPortal(companySlug, locale)
      .then((next) => !cancelled && setPortal(next))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [locale, companySlug]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set([...initialRecords, ...records].map((r) => r.category).filter(Boolean))
      ).sort(),
    [initialRecords, records]
  );

  async function handlePayAndUnlock(recordCode: string) {
    setBusyCode(recordCode);
    setError("");
    try {
      const email = requesterEmail.trim() || user?.email || "guest@example.com";
      const lo = await lookupApi.createOrder({ record_code: recordCode, requester_email: email });
      navigate(APP_ROUTES.CHECKOUT, {
        state: {
          flowType: "lookup",
          brand: portal?.ui_config.brand_name,
          order: {
            order_id: lo.lookup_order_id,
            order_number: lo.record_code,
            intent_id: lo.intent_id,
            total_cents: lo.fee_cents,
            customer_email: email,
          },
        },
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Paid lookup failed");
    } finally {
      setBusyCode("");
    }
  }

  if (!portal) {
    return (
      <Container size="sm" py="xl">
        <Paper withBorder radius="md" p="xl" ta="center">
          <Text size="sm" c="dimmed">
            {t.recordNotFound}
          </Text>
        </Paper>
      </Container>
    );
  }

  const accent = portal.ui_config.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const hasCommerce = portal.company.enabled_modules.includes(MODULE_KEYS.COMMERCE);

  return (
    <TenantPublicShell
      portal={portal}
      activePath={APP_ROUTES.PUBLIC_LOOKUP}
      pageTitle={t.publicLookupTitle}
      showCartButton={hasCommerce}
    >
      <Stack component="section" gap="md">
        <Group gap="xs" wrap="nowrap">
          <SearchCheck className="h-5 w-5 shrink-0" style={{ color: accent }} aria-hidden="true" />
          <div>
            <Title order={1} size="h2">
              {t.publicLookupTitle}
            </Title>
            <Text size="xs" c="dimmed" mt={2}>
              {t.publicLookupSubtitle}
            </Text>
          </div>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          <TextInput
            type="search"
            size="sm"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.currentTarget.value);
              setPage(1);
            }}
            placeholder={t.publicLookupSearchPlaceholder}
            aria-label={t.publicLookupSearchPlaceholder}
            leftSection={<Search className="h-4 w-4" aria-hidden="true" />}
          />
          <TextInput
            type="email"
            size="sm"
            value={requesterEmail}
            onChange={(e) => setRequesterEmail(e.currentTarget.value)}
            placeholder={t.lookupEmailPlaceholder}
            aria-label={t.lookupEmailPlaceholder}
            leftSection={<Mail className="h-4 w-4" aria-hidden="true" />}
          />
        </SimpleGrid>

        {categories.length > 0 && (
          <Group gap="xs" wrap="wrap">
            {["", ...categories].map((cat) => (
              <Button
                key={cat || "all"}
                type="button"
                radius="xl"
                size="compact-xs"
                variant={category === cat ? "filled" : "default"}
                style={category === cat ? { backgroundColor: accent, color: "#ffffff" } : undefined}
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
              >
                {cat || t.allCategories}
              </Button>
            ))}
          </Group>
        )}

        {error && (
          <Alert color="red" variant="light" radius="md">
            <Text size="xs">{error}</Text>
          </Alert>
        )}

        {records.length === 0 ? (
          <Paper withBorder radius="md" p="xl" ta="center">
            <Text size="sm" c="dimmed">
              {loading ? t.loadingRecord : t.publicLookupEmpty}
            </Text>
          </Paper>
        ) : (
          <SimpleGrid
            cols={{ base: 1, md: 2, xl: 3 }}
            spacing="md"
            style={loading ? { opacity: 0.7 } : undefined}
          >
            {records.map((rec) => (
              <Card key={rec.record_code} withBorder radius="md" padding="md">
                <Stack justify="space-between" gap="sm" h="100%">
                  <Stack gap={6}>
                    <Group justify="space-between" gap="xs" wrap="wrap">
                      <Text size="xs" fw={600} ff="monospace" c="teal">
                        {rec.record_code}
                      </Text>
                      <Group gap={4} wrap="nowrap">
                        <Badge variant="light" color="gray" size="xs" ff="monospace">
                          {rec.category}
                        </Badge>
                        <StatusBadge value={rec.status_badge} size="xs" />
                      </Group>
                    </Group>
                    <Title order={2} size="h5">
                      {rec.subject_name}
                    </Title>
                    <Text size="xs" c="dimmed">
                      {rec.summary}
                    </Text>
                    {rec.description && (
                      <Text size="xs" c="dimmed">
                        {rec.description}
                      </Text>
                    )}
                  </Stack>

                  <div>
                    <Divider mb="sm" />
                    <Group justify="space-between" gap="xs" wrap="wrap">
                      <Group gap={4} wrap="nowrap">
                        <Lock
                          className="h-3.5 w-3.5"
                          style={{ color: "var(--mantine-color-dimmed)" }}
                          aria-hidden="true"
                        />
                        <Text size="xs" fw={600} ff="monospace">
                          {formatMoney(rec.query_fee_cents)}
                        </Text>
                      </Group>
                      <Button
                        type="button"
                        size="xs"
                        onClick={() => handlePayAndUnlock(rec.record_code)}
                        loading={busyCode === rec.record_code}
                        style={{ backgroundColor: accent, color: "#ffffff" }}
                      >
                        {t.lookupUnlockBtn}
                      </Button>
                    </Group>
                  </div>
                </Stack>
              </Card>
            ))}
          </SimpleGrid>
        )}

        <PaginationBar
          page={page}
          pageSize={pageSize}
          total={total}
          maxPage={PAGINATION_LIMITS.MAX_PAGE}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </Stack>
    </TenantPublicShell>
  );
}
