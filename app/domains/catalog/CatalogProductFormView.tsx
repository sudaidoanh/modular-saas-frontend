import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { commerceApi, generateIdempotencyKey, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, CURATED_IMAGES, PRODUCT_IMAGE_PRESETS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category, TranslationsMap } from "~/core/schemas";
import { isSafeAssetUrl } from "~/core/tenant/tenantHost";
import { ImageUrlField } from "~/core/ui/ImageUrlField";
import { LocalizedFieldsInput } from "~/core/ui/LocalizedFieldsInput";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface CatalogProductFormViewProps {
  mode: "create" | "edit";
}

export function CatalogProductFormView({ mode }: CatalogProductFormViewProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [categories, setCategories] = useState<Category[]>([]);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [translations, setTranslations] = useState<TranslationsMap>({});
  const [imageUrl, setImageUrl] = useState<string>(CURATED_IMAGES.PRODUCT_COAT);
  const [branchId, setBranchId] = useState(dashboard.branches[0]?.id || "");
  const [categoryId, setCategoryId] = useState("");
  const [priceDollars, setPriceDollars] = useState("99.00");
  const [stockQty, setStockQty] = useState("25");
  const [versionLock, setVersionLock] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("product-create")
  );
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imageUrlError, setImageUrlError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  const resetCreateKey = () => {
    if (mode === "create") {
      setIdempotencyKey(generateIdempotencyKey("product-create"));
    }
  };

  const loadRecord = useCallback(async () => {
    if (!token) return;
    setLoading(mode === "edit");
    setError("");
    setImageUrlError("");
    setStaleConflict(false);
    try {
      const catList = await commerceApi.listCategories(token);
      setCategories(catList);
      if (mode === "edit" && id) {
        const prod = await commerceApi.getProductById(token, id);
        setSku(prod.sku);
        setName(prod.name);
        setDescription(prod.description || "");
        setSeoTitle(prod.seo_title || "");
        setSeoDescription(prod.seo_description || "");
        setTranslations(prod.translations ?? {});
        setImageUrl(prod.image_url || "");
        setBranchId(prod.branch_id ?? "");
        setCategoryId(prod.category_id ?? "");
        setPriceDollars((prod.price_cents / 100).toFixed(2));
        setStockQty(String(prod.stock_qty));
        setVersionLock(prod.version_lock);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load product");
    } finally {
      setLoading(false);
    }
  }, [token, mode, id]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setImageUrlError("");
    setStaleConflict(false);

    const trimmedImageUrl = imageUrl.trim();
    if (trimmedImageUrl && !isSafeAssetUrl(trimmedImageUrl)) {
      setImageUrlError(t.invalidImageUrlError);
      return;
    }

    setSaving(true);
    const payload = {
      sku: sku.trim(),
      name: name.trim(),
      description: description.trim(),
      seo_title: seoTitle.trim() || null,
      seo_description: seoDescription.trim() || null,
      translations,
      image_url: trimmedImageUrl || null,
      branch_id: branchId || null,
      category_id: categoryId || null,
      price_cents: Math.round(Number(priceDollars) * 100),
      stock_qty: Math.round(Number(stockQty)),
    };

    try {
      if (mode === "create") {
        await commerceApi.createProduct(token, payload, idempotencyKey);
        setIdempotencyKey(generateIdempotencyKey("product-create"));
      } else if (id) {
        await commerceApi.updateProduct(token, id, {
          ...payload,
          version_lock: versionLock,
        });
      }
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_CATALOG);
    } catch (err: unknown) {
      if (mode === "edit" && isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to save product");
      }
    } finally {
      setSaving(false);
    }
  }

  const bind =
    (setter: (v: string) => void) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setter(e.currentTarget.value);
      resetCreateKey();
    };

  const branchOptions = [
    { value: "", label: t.allBranches },
    ...dashboard.branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
  ];

  const categoryOptions = [
    { value: "", label: t.fieldNoCategory },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <Stack gap="lg" maw={768} mx="auto">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
        <Stack gap={6}>
          <Button
            component={Link}
            to={APP_ROUTES.ADMIN_CATALOG}
            variant="subtle"
            color="gray"
            size="compact-xs"
            px={0}
            w="fit-content"
            leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.backToList}
          </Button>
          <Title order={1} size="h3">
            {mode === "create" ? t.createProductTitle : t.editProductTitle}
          </Title>
        </Stack>
        {mode === "edit" && (
          <Badge
            data-testid="product-form-version"
            variant="light"
            color="teal"
            ff="monospace"
            size="md"
          >
            {t.versionLockLabel}: v{versionLock}
          </Badge>
        )}
      </Group>

      {staleConflict && <StaleVersionBanner onReload={loadRecord} reloading={loading} />}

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
      ) : (
        <Paper component="form" onSubmit={handleSubmit} withBorder p="lg" radius="md">
          <Stack gap="md">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <TextInput
                id="product-sku"
                name="sku"
                label={t.colSku}
                value={sku}
                onChange={bind(setSku)}
                placeholder="SKU-001"
                required
                withAsterisk={false}
                size="xs"
                styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
              />

              <TextInput
                id="product-name"
                name="name"
                label={t.fieldProductName}
                value={name}
                onChange={bind(setName)}
                placeholder="Single Origin Reserve"
                required
                withAsterisk={false}
                size="xs"
              />
            </SimpleGrid>

            <Textarea
              id="product-description"
              name="description"
              label={t.colDescription}
              rows={3}
              value={description}
              onChange={bind(setDescription)}
              size="xs"
            />

            <ImageUrlField
              inputId="product-image-url"
              label={t.imageUrlLabel}
              value={imageUrl}
              fallbackUrl={CURATED_IMAGES.PRODUCT_COAT}
              placeholder="/images/product-coat.svg"
              alt={name || t.fieldProductName}
              previewTestId="product-image-preview"
              errorTestId="product-image-url-error"
              error={imageUrlError}
              presets={PRODUCT_IMAGE_PRESETS}
              onChange={(nextUrl) => {
                setImageUrl(nextUrl);
                setImageUrlError("");
                resetCreateKey();
              }}
            />

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <NativeSelect
                id="product-branch"
                label={t.branchLabel}
                value={branchId}
                onChange={bind(setBranchId)}
                data={branchOptions}
                size="xs"
              />

              <NativeSelect
                id="product-category"
                label={t.colCategory}
                value={categoryId}
                onChange={bind(setCategoryId)}
                data={categoryOptions}
                size="xs"
              />

              <TextInput
                id="product-price"
                name="price_cents"
                type="number"
                step="0.01"
                min="0"
                label={t.catalogPriceLabel}
                value={priceDollars}
                onChange={bind(setPriceDollars)}
                required
                withAsterisk={false}
                size="xs"
                styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
              />

              <TextInput
                id="product-stock"
                type="number"
                min="0"
                step="1"
                label={t.catalogStockLabel}
                value={stockQty}
                onChange={bind(setStockQty)}
                required
                withAsterisk={false}
                size="xs"
                styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
              />

              <TextInput
                id="product-seo-title"
                label={t.seoTitleLabel}
                value={seoTitle}
                onChange={bind(setSeoTitle)}
                size="xs"
              />

              <TextInput
                id="product-seo-description"
                label={t.seoDescLabel}
                value={seoDescription}
                onChange={bind(setSeoDescription)}
                size="xs"
              />
            </SimpleGrid>

            <LocalizedFieldsInput
              value={translations}
              onChange={(next) => {
                setTranslations(next);
                resetCreateKey();
              }}
              fields={[
                { key: "name", label: t.fieldProductName, placeholder: name },
                {
                  key: "description",
                  label: t.colDescription,
                  multiline: true,
                  placeholder: description,
                },
                { key: "seo_title", label: t.seoTitleLabel, placeholder: seoTitle },
                { key: "seo_description", label: t.seoDescLabel, placeholder: seoDescription },
              ]}
            />

            <Divider />

            <Group justify="flex-end" gap="xs" wrap="wrap">
              <Button component={Link} to={APP_ROUTES.ADMIN_CATALOG} variant="default" size="xs">
                {t.actionCancel}
              </Button>
              <Button
                type="submit"
                size="xs"
                loading={saving}
                disabled={saving}
                data-testid="submit-product-form"
              >
                {saving ? t.saving : mode === "create" ? t.addProduct : t.actionSave}
              </Button>
            </Group>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
