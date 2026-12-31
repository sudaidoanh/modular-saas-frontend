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
import { blogApi, generateIdempotencyKey, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, BLOG_IMAGE_PRESETS, CURATED_IMAGES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationsMap } from "~/core/schemas";
import { isSafeAssetUrl, resolveAssetUrl } from "~/core/tenant/tenantHost";
import { LocalizedFieldsInput } from "~/core/ui/LocalizedFieldsInput";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface BlogPostFormViewProps {
  mode: "create" | "edit";
}

const MONO_STYLE = {
  input: {
    fontFamily: "var(--mantine-font-family-monospace)",
    fontSize: "var(--mantine-font-size-xs)",
  },
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function BlogPostFormView({ mode }: BlogPostFormViewProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [excerpt, setExcerpt] = useState("");
  const [contentMd, setContentMd] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [translations, setTranslations] = useState<TranslationsMap>({});
  const [coverImageUrl, setCoverImageUrl] = useState<string>(CURATED_IMAGES.BLOG_RETAIL);
  const [isPublished, setIsPublished] = useState(true);
  const [versionLock, setVersionLock] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey("blog-create"));
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [coverUrlError, setCoverUrlError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  const resetCreateKey = () => {
    if (mode === "create") setIdempotencyKey(generateIdempotencyKey("blog-create"));
  };

  const loadRecord = useCallback(async () => {
    if (!token || mode !== "edit" || !id) return;
    setLoading(true);
    setError("");
    setCoverUrlError("");
    setStaleConflict(false);
    try {
      const post = await blogApi.getPostById(token, id);
      setTitle(post.title);
      setSlug(post.slug);
      setSlugEdited(true);
      setExcerpt(post.excerpt);
      setContentMd(post.content_md);
      setSeoTitle(post.seo_title);
      setSeoDescription(post.seo_description);
      setTranslations(post.translations ?? {});
      setCoverImageUrl(post.cover_image_url || "");
      setIsPublished(post.is_published);
      setVersionLock(post.version_lock);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load blog post");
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
    setCoverUrlError("");
    setStaleConflict(false);

    const normalizedTitle = title.trim();
    const normalizedExcerpt = excerpt.trim();
    const trimmedCover = coverImageUrl.trim();
    if (trimmedCover && !isSafeAssetUrl(trimmedCover)) {
      setCoverUrlError(t.invalidImageUrlError);
      return;
    }
    const normalizedCover = trimmedCover || null;
    setSaving(true);

    try {
      const shared = {
        title: normalizedTitle,
        excerpt: normalizedExcerpt,
        content_md: contentMd,
        seo_title: seoTitle.trim() || normalizedTitle,
        seo_description: seoDescription.trim() || normalizedExcerpt,
        cover_image_url: normalizedCover,
        is_published: isPublished,
        translations,
      };
      if (mode === "create") {
        await blogApi.createPost(
          token,
          { ...shared, slug: slug.trim() || slugify(normalizedTitle) },
          idempotencyKey
        );
        setIdempotencyKey(generateIdempotencyKey("blog-create"));
      } else if (id) {
        await blogApi.updatePost(token, id, { ...shared, version_lock: versionLock });
      }
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_BLOG);
    } catch (err: unknown) {
      if (mode === "edit" && isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to save blog post");
      }
    } finally {
      setSaving(false);
    }
  }

  const coverPreviewSrc = resolveAssetUrl(coverImageUrl) ?? CURATED_IMAGES.BLOG_RETAIL;

  return (
    <Stack gap="lg" maw={768} mx="auto">
      <Group justify="space-between" align="flex-end" gap="sm" wrap="wrap">
        <Stack gap={6}>
          <Button
            component={Link}
            to={APP_ROUTES.ADMIN_BLOG}
            variant="subtle"
            color="gray"
            size="xs"
            w="fit-content"
            px={4}
            leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.backToList}
          </Button>
          <Title order={1} size="h2">
            {mode === "create" ? t.createPostTitle : t.editPostTitle}
          </Title>
        </Stack>
        {mode === "edit" && (
          <Group gap="xs">
            {slug && (
              <Badge variant="light" color="gray" radius="sm" ff="monospace">
                /{slug}
              </Badge>
            )}
            <Badge
              data-testid="blog-form-version"
              variant="light"
              color="teal"
              radius="sm"
              ff="monospace"
            >
              {t.versionLockLabel}: v{versionLock}
            </Badge>
          </Group>
        )}
      </Group>

      {staleConflict && <StaleVersionBanner onReload={loadRecord} reloading={loading} />}
      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}

      {loading ? (
        <Paper withBorder radius="md" p="xl">
          <Text size="xs" c="dimmed" ta="center">
            {t.loadingRecord}
          </Text>
        </Paper>
      ) : (
        <Paper withBorder radius="md" p="lg" component="form" onSubmit={handleSubmit}>
          <Stack gap="md">
            <SimpleGrid cols={{ base: 1, sm: mode === "create" ? 2 : 1 }} spacing="md">
              <TextInput
                id="blog-title"
                name="title"
                label={t.colTitle}
                value={title}
                onChange={(e) => {
                  const next = e.currentTarget.value;
                  setTitle(next);
                  if (mode === "create" && !slugEdited) setSlug(slugify(next));
                  resetCreateKey();
                }}
                placeholder="Article Title"
                required
                withAsterisk={false}
                size="xs"
              />
              {mode === "create" && (
                <TextInput
                  id="blog-slug"
                  name="slug"
                  label={t.colSlug}
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.currentTarget.value);
                    setSlugEdited(true);
                    resetCreateKey();
                  }}
                  placeholder="article-slug"
                  required
                  withAsterisk={false}
                  size="xs"
                  styles={MONO_STYLE}
                />
              )}
            </SimpleGrid>

            <Stack gap="xs">
              <Paper withBorder radius="md" className="aspect-video max-w-md overflow-hidden">
                <img
                  src={coverPreviewSrc}
                  alt={title || "Cover preview"}
                  data-testid="blog-cover-preview"
                  className="h-full w-full object-cover"
                />
              </Paper>
              <TextInput
                id="blog-cover-url"
                label={t.coverImageUrlLabel}
                value={coverImageUrl}
                aria-invalid={Boolean(coverUrlError)}
                placeholder="/images/blog-retail.svg"
                error={
                  coverUrlError ? (
                    <span role="alert" data-testid="blog-cover-url-error">
                      {coverUrlError}
                    </span>
                  ) : undefined
                }
                size="xs"
                styles={MONO_STYLE}
                onChange={(e) => {
                  setCoverImageUrl(e.currentTarget.value);
                  setCoverUrlError("");
                  resetCreateKey();
                }}
              />
              <Stack gap={4}>
                <Text size="11px" fw={500} c="dimmed">
                  {t.fieldQuickPresetImages}
                </Text>
                <Group gap="xs" wrap="wrap">
                  {BLOG_IMAGE_PRESETS.map((preset) => (
                    <Button
                      key={preset.url}
                      type="button"
                      variant={coverImageUrl === preset.url ? "filled" : "default"}
                      color="teal"
                      size="xs"
                      onClick={() => {
                        setCoverImageUrl(preset.url);
                        setCoverUrlError("");
                        resetCreateKey();
                      }}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </Group>
              </Stack>
            </Stack>

            <TextInput
              id="blog-excerpt"
              name="excerpt"
              label={t.fieldExcerpt}
              value={excerpt}
              onChange={(e) => {
                setExcerpt(e.currentTarget.value);
                resetCreateKey();
              }}
              placeholder="Short SEO excerpt"
              required
              withAsterisk={false}
              size="xs"
            />
            <Textarea
              id="blog-content"
              name="content"
              data-field="content_md"
              label={t.fieldContentMarkdown}
              rows={6}
              value={contentMd}
              onChange={(e) => {
                setContentMd(e.currentTarget.value);
                resetCreateKey();
              }}
              placeholder="Markdown content..."
              required
              withAsterisk={false}
              size="xs"
              styles={MONO_STYLE}
            />

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <TextInput
                id="blog-seo-title"
                label={t.fieldSeoTitle}
                value={seoTitle}
                onChange={(e) => {
                  setSeoTitle(e.currentTarget.value);
                  resetCreateKey();
                }}
                placeholder="Defaults to article title"
                size="xs"
              />
              <TextInput
                id="blog-seo-description"
                label={t.fieldSeoDescription}
                value={seoDescription}
                onChange={(e) => {
                  setSeoDescription(e.currentTarget.value);
                  resetCreateKey();
                }}
                placeholder="Defaults to excerpt"
                size="xs"
              />
            </SimpleGrid>

            <Checkbox
              label={t.fieldPublished}
              size="xs"
              checked={isPublished}
              onChange={(e) => {
                setIsPublished(e.currentTarget.checked);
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
                { key: "title", label: t.colTitle, placeholder: title },
                { key: "excerpt", label: t.fieldExcerpt, placeholder: excerpt },
                { key: "content_md", label: t.fieldContentMarkdown, multiline: true },
                { key: "seo_title", label: t.seoTitleLabel, placeholder: seoTitle },
                { key: "seo_description", label: t.seoDescLabel, placeholder: seoDescription },
              ]}
            />

            <Divider />

            <Group justify="flex-end" gap="xs">
              <Button component={Link} to={APP_ROUTES.ADMIN_BLOG} variant="default" size="xs">
                {t.actionCancel}
              </Button>
              <Button
                type="submit"
                loading={saving}
                disabled={saving}
                data-testid="submit-blog-form"
                size="xs"
              >
                {saving ? t.saving : mode === "create" ? t.blogCreatePost : t.actionSave}
              </Button>
            </Group>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
