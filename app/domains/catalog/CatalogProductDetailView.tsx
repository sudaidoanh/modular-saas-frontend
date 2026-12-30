import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Grid,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { commerceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, CURATED_IMAGES, PERMISSIONS, adminCatalogEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Product } from "~/core/schemas";
import { formatMoney, resolveAssetUrl } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StatusBadge } from "~/core/ui/StatusBadge";
import { TranslationsPreviewCard } from "~/core/ui/TranslationsPreviewCard";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function CatalogProductDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.CATALOG_WRITE);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadProduct = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setProduct(await commerceApi.getProductById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load product");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  async function handleDelete() {
    if (!token || !product) return;
    setDeleting(true);
    setError("");
    try {
      await commerceApi.deleteProduct(token, product.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_CATALOG);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Button
          component={Link}
          to={APP_ROUTES.ADMIN_CATALOG}
          variant="subtle"
          color="gray"
          size="compact-xs"
          px={0}
          leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t.backToList}
        </Button>

        {product && canWrite && (
          <Group gap="xs">
            <Button
              component={Link}
              to={adminCatalogEditPath(product.id)}
              data-testid="detail-edit-product"
              variant="default"
              size="xs"
              leftSection={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.editRecord}
            </Button>
            <Button
              type="button"
              color="red"
              variant="light"
              size="xs"
              data-testid="detail-delete-product"
              onClick={() => setConfirmOpen(true)}
              leftSection={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.actionDelete}
            </Button>
          </Group>
        )}
      </Group>

      {error && (
        <Alert color="red" variant="light">
          {error}
        </Alert>
      )}

      {loading ? (
        <Paper withBorder p="xl" radius="md" ta="center">
          <Text size="xs" c="dimmed">
            {t.loadingRecord}
          </Text>
        </Paper>
      ) : !product ? (
        <Paper withBorder p="xl" radius="md" ta="center">
          <Text size="xs" c="dimmed">
            {t.recordNotFound}
          </Text>
        </Paper>
      ) : (
        <Paper withBorder p="lg" radius="md">
          <Stack gap="lg">
            <Grid gutter="lg">
              <Grid.Col span={{ base: 12, lg: 5 }}>
                <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
                  <img
                    src={resolveAssetUrl(product.image_url) ?? CURATED_IMAGES.PRODUCT_COAT}
                    alt={product.translations?.[locale]?.name?.trim() || product.name}
                    className="aspect-square w-full object-cover"
                  />
                </Paper>
              </Grid.Col>

              <Grid.Col span={{ base: 12, lg: 7 }}>
                <Stack gap="md">
                  <Group gap="xs" wrap="wrap">
                    <Badge variant="light" color="gray" ff="monospace" size="sm">
                      {product.sku}
                    </Badge>
                    <Badge
                      data-testid="product-version-lock"
                      variant="light"
                      color="teal"
                      ff="monospace"
                      size="sm"
                    >
                      {t.versionLockLabel}: v{product.version_lock}
                    </Badge>
                    <StatusBadge value={product.is_active ? "active" : "archived"} size="sm" />
                  </Group>

                  <Title order={1} size="h3">
                    {product.translations?.[locale]?.name?.trim() || product.name}
                  </Title>

                  <Text size="sm" c="dimmed" lh={1.6}>
                    {product.translations?.[locale]?.description?.trim() ||
                      product.description ||
                      "—"}
                  </Text>

                  <Paper withBorder p="md" radius="md">
                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" component="dl" m={0}>
                      <div>
                        <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                          {t.catalogPriceLabel}
                        </Text>
                        <Text component="dd" size="lg" fw={700} m={0} mt={4}>
                          {formatMoney(product.price_cents, product.currency)}
                        </Text>
                      </div>
                      <div>
                        <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                          {t.catalogStockLabel}
                        </Text>
                        <Text
                          component="dd"
                          size="lg"
                          fw={700}
                          ff="monospace"
                          c="teal"
                          m={0}
                          mt={4}
                        >
                          {product.stock_qty}
                        </Text>
                      </div>
                      <div>
                        <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                          {t.colCategory}
                        </Text>
                        <Text component="dd" size="sm" fw={500} m={0} mt={4}>
                          {product.category_name || "—"}
                        </Text>
                      </div>
                      <div>
                        <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                          {t.branchLabel}
                        </Text>
                        <Text component="dd" size="sm" fw={500} m={0} mt={4}>
                          {product.branch_name || t.allBranches}
                        </Text>
                      </div>
                      <div>
                        <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                          {t.seoTitleLabel}
                        </Text>
                        <Text component="dd" size="xs" fw={500} m={0} mt={4}>
                          {product.translations?.[locale]?.seo_title?.trim() ||
                            product.seo_title ||
                            "—"}
                        </Text>
                      </div>
                      <div>
                        <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                          {t.seoDescLabel}
                        </Text>
                        <Text component="dd" size="xs" c="dimmed" m={0} mt={4}>
                          {product.translations?.[locale]?.seo_description?.trim() ||
                            product.seo_description ||
                            "—"}
                        </Text>
                      </div>
                    </SimpleGrid>
                  </Paper>
                </Stack>
              </Grid.Col>
            </Grid>

            <TranslationsPreviewCard
              translations={product.translations}
              fields={[
                { key: "name", label: t.fieldProductName },
                { key: "description", label: t.colDescription },
                { key: "seo_title", label: t.seoTitleLabel },
                { key: "seo_description", label: t.seoDescLabel },
              ]}
            />
          </Stack>
        </Paper>
      )}

      <ConfirmDangerModal
        open={confirmOpen}
        title={t.dangerDeleteTitle}
        description={product ? `${product.name} (${product.sku}) — ${t.dangerDeleteDesc}` : ""}
        confirmLabel={t.actionDelete}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </Stack>
  );
}
