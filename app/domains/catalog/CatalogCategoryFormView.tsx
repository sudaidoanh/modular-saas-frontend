import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Divider,
  Group,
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
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationsMap } from "~/core/schemas";
import { LocalizedFieldsInput } from "~/core/ui/LocalizedFieldsInput";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface CatalogCategoryFormViewProps {
  mode: "create" | "edit";
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function CatalogCategoryFormView({ mode }: CatalogCategoryFormViewProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [translations, setTranslations] = useState<TranslationsMap>({});
  const [icon, setIcon] = useState("tag");
  const [sortOrder, setSortOrder] = useState("0");
  const [isVisible, setIsVisible] = useState(true);
  const [versionLock, setVersionLock] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("category-create")
  );
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  const resetCreateKey = () => {
    if (mode === "create") {
      setIdempotencyKey(generateIdempotencyKey("category-create"));
    }
  };

  const loadRecord = useCallback(async () => {
    if (!token || mode !== "edit" || !id) return;
    setLoading(true);
    setError("");
    setStaleConflict(false);
    try {
      const cat = await commerceApi.getCategoryById(token, id);
      setName(cat.name);
      setSlug(cat.slug);
      setDescription(cat.description || "");
      setTranslations(cat.translations ?? {});
      setIcon(cat.icon || "tag");
      setSortOrder(String(cat.sort_order));
      setIsVisible(cat.is_visible);
      setVersionLock(cat.version_lock);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load category");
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
    setSaving(true);
    setError("");
    setStaleConflict(false);

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      icon: icon.trim() || "tag",
      sort_order: Number(sortOrder) || 0,
      is_visible: isVisible,
      translations,
    };

    try {
      if (mode === "create") {
        await commerceApi.createCategory(token, payload, idempotencyKey);
        setIdempotencyKey(generateIdempotencyKey("category-create"));
      } else if (id) {
        await commerceApi.updateCategory(token, id, {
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
        setError(err instanceof Error ? err.message : "Failed to save category");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="lg" maw={672} mx="auto">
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
            {mode === "create" ? t.createCategoryTitle : t.editCategoryTitle}
          </Title>
        </Stack>
        {mode === "edit" && (
          <Badge
            data-testid="category-form-version"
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
                id="category-name"
                name="name"
                label={t.fieldCategoryName}
                value={name}
                onChange={(e) => {
                  const val = e.currentTarget.value;
                  setName(val);
                  if (mode === "create") setSlug(slugify(val));
                  resetCreateKey();
                }}
                placeholder="Espresso"
                required
                withAsterisk={false}
                size="xs"
              />

              <TextInput
                id="category-slug"
                name="slug"
                label={t.colSlug}
                value={slug}
                onChange={(e) => {
                  setSlug(e.currentTarget.value);
                  resetCreateKey();
                }}
                placeholder="espresso"
                required
                withAsterisk={false}
                size="xs"
                styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
              />
            </SimpleGrid>

            <Textarea
              id="category-description"
              name="description"
              label={t.colDescription}
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.currentTarget.value);
                resetCreateKey();
              }}
              size="xs"
            />

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <TextInput
                id="category-icon"
                label={t.colIcon}
                value={icon}
                onChange={(e) => {
                  setIcon(e.currentTarget.value);
                  resetCreateKey();
                }}
                size="xs"
                styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
              />

              <TextInput
                id="category-sort"
                type="number"
                label={t.colSortOrder}
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.currentTarget.value);
                  resetCreateKey();
                }}
                size="xs"
                styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
              />
            </SimpleGrid>

            <Checkbox
              label={t.fieldVisibleOnStorefront}
              size="xs"
              checked={isVisible}
              onChange={(e) => {
                setIsVisible(e.currentTarget.checked);
                resetCreateKey();
              }}
            />

            <LocalizedFieldsInput
              value={translations}
              onChange={(next) => {
                setTranslations(next);
                resetCreateKey();
              }}
              fields={[
                { key: "name", label: t.fieldCategoryName, placeholder: name },
                {
                  key: "description",
                  label: t.colDescription,
                  multiline: true,
                  placeholder: description,
                },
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
                data-testid="submit-category-form"
              >
                {saving ? t.saving : mode === "create" ? t.addCategory : t.actionSave}
              </Button>
            </Group>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
