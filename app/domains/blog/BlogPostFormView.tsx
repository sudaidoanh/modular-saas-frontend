import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { blogApi, generateIdempotencyKey, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, BLOG_IMAGE_PRESETS, CURATED_IMAGES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import { isSafeAssetUrl } from "~/core/tenant/tenantHost";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface BlogPostFormViewProps {
  mode: "create" | "edit";
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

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
    if (mode === "create") {
      setIdempotencyKey(generateIdempotencyKey("blog-create"));
    }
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
      if (mode === "create") {
        await blogApi.createPost(
          token,
          {
            slug: slug.trim() || slugify(normalizedTitle),
            title: normalizedTitle,
            excerpt: normalizedExcerpt,
            content_md: contentMd,
            seo_title: seoTitle.trim() || normalizedTitle,
            seo_description: seoDescription.trim() || normalizedExcerpt,
            cover_image_url: normalizedCover,
            is_published: isPublished,
          },
          idempotencyKey
        );
        setIdempotencyKey(generateIdempotencyKey("blog-create"));
      } else if (id) {
        await blogApi.updatePost(token, id, {
          title: normalizedTitle,
          excerpt: normalizedExcerpt,
          content_md: contentMd,
          seo_title: seoTitle.trim() || normalizedTitle,
          seo_description: seoDescription.trim() || normalizedExcerpt,
          cover_image_url: normalizedCover,
          is_published: isPublished,
          version_lock: versionLock,
        });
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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={APP_ROUTES.ADMIN_BLOG}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-stone-900">
            {mode === "create" ? t.createPostTitle : t.editPostTitle}
          </h1>
        </div>
        {mode === "edit" && (
          <div className="flex items-center gap-2">
            {slug && (
              <span className="rounded-lg bg-stone-100 px-2.5 py-1 font-mono text-xs text-stone-700">
                /{slug}
              </span>
            )}
            <span
              data-testid="blog-form-version"
              className="rounded-lg bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800"
            >
              {t.versionLockLabel}: v{versionLock}
            </span>
          </div>
        )}
      </div>

      {staleConflict && <StaleVersionBanner onReload={loadRecord} reloading={loading} />}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.loadingRecord}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-stone-200 bg-white p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={mode === "create" ? "" : "sm:col-span-2"}>
              <label htmlFor="blog-title" className="mb-1 block text-xs font-medium text-stone-700">
                Title
              </label>
              <input
                id="blog-title"
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  if (mode === "create" && !slugEdited) {
                    setSlug(slugify(next));
                  }
                  resetCreateKey();
                }}
                placeholder="Article Title"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            {mode === "create" && (
              <div>
                <label
                  htmlFor="blog-slug"
                  className="mb-1 block text-xs font-medium text-stone-700"
                >
                  Slug
                </label>
                <input
                  id="blog-slug"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    setSlugEdited(true);
                    resetCreateKey();
                  }}
                  placeholder="article-slug"
                  required
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
                />
              </div>
            )}

            <div className="sm:col-span-2 space-y-2">
              <label htmlFor="blog-cover-url" className="block text-xs font-medium text-stone-700">
                {t.coverImageUrlLabel}
              </label>
              <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50 aspect-video max-w-md">
                <img
                  src={
                    isSafeAssetUrl(coverImageUrl)
                      ? coverImageUrl.trim()
                      : CURATED_IMAGES.BLOG_RETAIL
                  }
                  alt={title || "Cover preview"}
                  data-testid="blog-cover-preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <input
                id="blog-cover-url"
                type="text"
                value={coverImageUrl}
                aria-invalid={Boolean(coverUrlError)}
                onChange={(e) => {
                  setCoverImageUrl(e.target.value);
                  setCoverUrlError("");
                  resetCreateKey();
                }}
                placeholder="/images/blog-retail.svg"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
              {coverUrlError && (
                <p
                  role="alert"
                  data-testid="blog-cover-url-error"
                  className="text-xs font-medium text-red-600"
                >
                  {coverUrlError}
                </p>
              )}
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-stone-500">{t.imagePresetLabel}</p>
                <div className="flex flex-wrap gap-1.5">
                  {BLOG_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setCoverImageUrl(preset.url);
                        setCoverUrlError("");
                        resetCreateKey();
                      }}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                        coverImageUrl === preset.url
                          ? "border-teal-600 bg-teal-50 text-teal-800"
                          : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="blog-excerpt"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Excerpt
              </label>
              <input
                id="blog-excerpt"
                value={excerpt}
                onChange={(e) => {
                  setExcerpt(e.target.value);
                  resetCreateKey();
                }}
                placeholder="Short SEO excerpt"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="blog-content"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Content (Markdown)
              </label>
              <textarea
                id="blog-content"
                rows={6}
                value={contentMd}
                onChange={(e) => {
                  setContentMd(e.target.value);
                  resetCreateKey();
                }}
                placeholder="Markdown content..."
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="blog-seo-title"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                SEO Title
              </label>
              <input
                id="blog-seo-title"
                value={seoTitle}
                onChange={(e) => {
                  setSeoTitle(e.target.value);
                  resetCreateKey();
                }}
                placeholder="Defaults to article title"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="blog-seo-description"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                SEO Description
              </label>
              <input
                id="blog-seo-description"
                value={seoDescription}
                onChange={(e) => {
                  setSeoDescription(e.target.value);
                  resetCreateKey();
                }}
                placeholder="Defaults to excerpt"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => {
                    setIsPublished(e.target.checked);
                    resetCreateKey();
                  }}
                  className="rounded border-stone-300"
                />
                <span>Published</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4">
            <Link
              to={APP_ROUTES.ADMIN_BLOG}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.actionCancel}
            </Link>
            <button
              type="submit"
              disabled={saving}
              data-testid="submit-blog-form"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? t.saving : mode === "create" ? t.blogCreatePost : t.actionSave}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
