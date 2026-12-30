import { useEffect, useRef, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Group,
  Paper,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { Building2, Package, ShoppingBag, Tag, UserCheck } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { publicSeoApi } from "~/core/api/domainApis";
import { APP_ROUTES, SEO_DEFAULTS, STORAGE_KEYS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PublicProductDetail } from "~/core/schemas";
import { formatMoney, resolveAssetUrl, resolveProductImage } from "~/core/tenant/tenantHost";
import { translateEnum } from "~/core/ui/StatusBadge";
import { ThemeToggle } from "~/core/ui/ThemeToggle";

export function ProductDetailView({
  detail: initialDetail,
}: {
  detail: PublicProductDetail | null;
}) {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<PublicProductDetail | null>(initialDetail);
  const loadedLocaleRef = useRef<string>(locale);

  useEffect(() => {
    setDetail(initialDetail);
  }, [initialDetail]);

  const sku = detail?.product.sku;
  const companySlug = detail?.company.slug;

  useEffect(() => {
    if (loadedLocaleRef.current === locale || !sku || !companySlug) return;
    loadedLocaleRef.current = locale;
    let cancelled = false;
    publicSeoApi
      .getProduct(sku, companySlug, locale)
      .then((fresh) => {
        if (!cancelled) setDetail(fresh);
      })
      .catch(() => {
        // Fallback seamlessly to inline translations[locale] when API reload is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [locale, sku, companySlug]);

  const localizedProduct = detail?.product.translations?.[locale];
  const displayName = localizedProduct?.name?.trim() || detail?.product.name || "";
  const localizedBrand =
    detail?.ui_config.translations?.[locale]?.brand_name?.trim() ||
    detail?.ui_config.brand_name ||
    "";

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (displayName && localizedBrand) {
      document.title = `${displayName} — ${localizedBrand}`;
    } else if (!detail) {
      document.title = t.productNotFoundTitle;
    }
  }, [detail, displayName, localizedBrand, locale, t.productNotFoundTitle]);

  if (!detail) {
    return (
      <Box mih="100vh" className="overflow-x-clip">
        <Container size="sm" py={64}>
          <Paper withBorder radius="lg" p="xl" ta="center">
            <Stack align="center" gap="md">
              <Package
                className="h-10 w-10"
                style={{ color: "var(--mantine-color-dimmed)" }}
                aria-hidden="true"
              />
              <Title order={1} size="h3">
                {t.productNotFoundTitle}
              </Title>
              <Text size="sm" c="dimmed">
                {t.productNotFoundDesc}
              </Text>
              <Button component={Link} to={APP_ROUTES.HOME} size="xs">
                {t.backToPortal}
              </Button>
            </Stack>
          </Paper>
        </Container>
      </Box>
    );
  }

  const { company, ui_config: ui, product, branch_stock: branchStock } = detail;
  const displayDesc = localizedProduct?.description?.trim() || product.description;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const safeLogoUrl = resolveAssetUrl(ui.logo_url);
  const hasStock = product.stock_qty > 0 || branchStock.some((row) => row.stock_qty > 0);
  const rawImageUrl = product.image_url?.trim() || "";
  const safeImageUrl = rawImageUrl
    ? resolveAssetUrl(rawImageUrl)
    : resolveProductImage(null, product.sku, product.category_slug);

  function handleAddToCart() {
    if (!hasStock) return;
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(
        STORAGE_KEYS.PENDING_CART_ITEM,
        JSON.stringify({
          product_id: product.id,
          sku: product.sku,
          name: displayName,
          price_cents: product.price_cents,
        })
      );
      window.sessionStorage.setItem(STORAGE_KEYS.PENDING_CART_SKU, product.sku);
    }
    navigate(`${APP_ROUTES.HOME}?openCart=1`);
  }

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
                  alt={localizedBrand}
                  data-testid="tenant-brand-logo"
                  className="h-8 w-8 shrink-0 rounded-lg object-contain"
                />
              ) : (
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
              )}
              <div className="min-w-0">
                <Group gap={6} wrap="nowrap">
                  <Link
                    to={APP_ROUTES.HOME}
                    className="truncate text-base font-bold hover:underline"
                  >
                    {localizedBrand}
                  </Link>
                  <Badge
                    variant="light"
                    color="gray"
                    size="xs"
                    ff="monospace"
                    className="hidden shrink-0 sm:inline-flex"
                  >
                    {t.storefrontPlanBannerPrefix}: {translateEnum(company.plan_code, t)}
                  </Badge>
                </Group>
                <Text size="xs" c="dimmed" ff="monospace" truncate>
                  {company.slug}
                  {SUBDOMAINS.LOCALHOST_SUFFIX}
                </Text>
              </div>
            </Group>

            <Group gap={6} wrap="wrap">
              <ThemeToggle />
              <LanguageSwitcher />
              <Button
                component={Link}
                to={`${APP_ROUTES.HOME}?openCart=1`}
                size="xs"
                leftSection={<ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                style={{ backgroundColor: accent, color: "#ffffff" }}
              >
                {t.cartLabel}
              </Button>
              <Button
                component={Link}
                to={APP_ROUTES.MY_PORTAL}
                variant="default"
                size="xs"
                leftSection={<UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              >
                {t.myPortalLink}
              </Button>
              <Button component={Link} to={APP_ROUTES.HOME} variant="default" size="xs">
                {t.backToPortal}
              </Button>
            </Group>
          </Group>
        </Container>
      </Box>

      <Container component="main" size="lg" py={{ base: "md", sm: "xl" }}>
        <Stack gap="lg">
          <Group
            component="nav"
            aria-label="Breadcrumb"
            gap={6}
            wrap="wrap"
            style={{ color: "var(--mantine-color-dimmed)" }}
          >
            <Link to={APP_ROUTES.HOME} className="text-xs font-medium hover:underline">
              {localizedBrand}
            </Link>
            <Text size="xs" c="dimmed">
              /
            </Text>
            <Link to={APP_ROUTES.PUBLIC_CATALOG} className="text-xs hover:underline">
              {t.productsHeading}
            </Link>
            <Text size="xs" c="dimmed">
              /
            </Text>
            <Text size="xs" ff="monospace" className="break-all">
              {product.sku}
            </Text>
          </Group>

          <Paper component="section" withBorder radius="lg" p={{ base: "md", sm: "xl" }}>
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
              <Stack gap="md" className="min-w-0 flex-1">
                <Group gap="xs" wrap="wrap">
                  <Badge
                    variant="light"
                    color="gray"
                    size="sm"
                    ff="monospace"
                    leftSection={<Tag className="h-3 w-3 shrink-0" aria-hidden="true" />}
                  >
                    {product.sku}
                  </Badge>
                  {product.category_name && (
                    <Badge
                      variant="filled"
                      size="sm"
                      style={{ backgroundColor: accent, color: "#ffffff" }}
                    >
                      {product.category_name}
                    </Badge>
                  )}
                </Group>

                <Title order={1} size="h2">
                  {displayName}
                </Title>

                <Text size="sm" c="dimmed" maw={640} lh={1.65}>
                  {displayDesc}
                </Text>

                {safeImageUrl && (
                  <Box pt={4}>
                    <img
                      src={safeImageUrl}
                      alt={displayName}
                      className="aspect-[4/3] max-h-80 w-full max-w-xl rounded-xl object-cover"
                      style={{ border: "1px solid var(--mantine-color-default-border)" }}
                    />
                  </Box>
                )}
              </Stack>

              <Paper withBorder radius="md" p="lg" className="w-full shrink-0 md:w-64">
                <Stack gap="xs">
                  <Text size="xs" fw={600} tt="uppercase" c="dimmed">
                    {product.currency}
                  </Text>
                  <Text size="xl" fw={700} style={{ fontSize: "1.75rem", lineHeight: 1.15 }}>
                    {formatMoney(product.price_cents, product.currency)}
                  </Text>
                  <Text size="xs" c="dimmed">
                    <Text component="span" fw={700} c="var(--mantine-color-text)">
                      {product.stock_qty}
                    </Text>{" "}
                    {t.inStock}
                  </Text>
                  <Button
                    type="button"
                    fullWidth
                    mt="xs"
                    onClick={handleAddToCart}
                    disabled={!hasStock}
                    leftSection={
                      <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    }
                    style={{ backgroundColor: accent, color: "#ffffff" }}
                  >
                    {t.addToCartBtn}
                  </Button>
                  <Button
                    component={Link}
                    to={APP_ROUTES.PUBLIC_CATALOG}
                    variant="default"
                    size="xs"
                    fullWidth
                  >
                    {t.viewAllCatalogBtn}
                  </Button>
                </Stack>
              </Paper>
            </div>
          </Paper>

          <Paper component="section" withBorder radius="lg" p={{ base: "md", sm: "lg" }}>
            <Group gap="xs" pb="sm">
              <Building2
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--mantine-color-dimmed)" }}
                aria-hidden="true"
              />
              <Title order={2} size="h5">
                {t.branchAvailabilityTitle}
              </Title>
            </Group>
            <Divider mb="md" />

            {branchStock.length === 0 ? (
              <Text size="sm" c="dimmed" py="md">
                {product.stock_qty} {t.inStock}
              </Text>
            ) : (
              <Table.ScrollContainer minWidth={380}>
                <Table highlightOnHover verticalSpacing="sm">
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{t.branchLabel}</Table.Th>
                      <Table.Th>{t.cityLabel}</Table.Th>
                      <Table.Th ta="right">{t.colStock}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {branchStock.map((row) => (
                      <Table.Tr key={row.branch_id}>
                        <Table.Td>
                          <Text size="sm" fw={500}>
                            {row.branch_name}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" c="dimmed">
                            {row.city}
                          </Text>
                        </Table.Td>
                        <Table.Td ta="right">
                          <Badge
                            variant="light"
                            color={row.stock_qty > 0 ? "teal" : "gray"}
                            size="sm"
                            ff="monospace"
                          >
                            {row.stock_qty} {t.inStock}
                          </Badge>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
}
