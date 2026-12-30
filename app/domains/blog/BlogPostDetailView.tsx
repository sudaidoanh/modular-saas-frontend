import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft, BookOpen, Pencil, Trash2 } from "lucide-react";
import { blogApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, CURATED_IMAGES, PERMISSIONS, adminBlogEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BlogPost } from "~/core/schemas";
import { resolveAssetUrl } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { TranslationsPreviewCard } from "~/core/ui/TranslationsPreviewCard";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BlogPostDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.BLOG_WRITE);

  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadPost = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setPost(await blogApi.getPostById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load blog post");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadPost();
  }, [loadPost]);

  async function confirmDelete() {
    if (!token || !post) return;
    setDeleting(true);
    setError("");
    try {
      await blogApi.deletePost(token, post.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_BLOG);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete blog post");
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={APP_ROUTES.ADMIN_BLOG}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
        </Link>

        {post && canWrite && (
          <div className="flex items-center gap-2">
            <Link
              to={adminBlogEditPath(post.id)}
              data-testid="detail-edit-post"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Pencil className="h-3.5 w-3.5" /> {t.editRecord}
            </Link>
            <button
              type="button"
              data-testid="detail-delete-post"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" /> {t.actionDelete}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.loadingRecord}
        </div>
      ) : !post ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.recordNotFound}
        </div>
      ) : (
        <article className="space-y-5 overflow-hidden rounded-xl border border-stone-200 bg-white p-6">
          <div className="aspect-video overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
            <img
              src={resolveAssetUrl(post.cover_image_url) ?? CURATED_IMAGES.BLOG_RETAIL}
              alt={post.translations?.[locale]?.title?.trim() || post.title}
              data-testid="blog-detail-cover"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-xs text-stone-700">
              /{post.slug}
            </span>
            <span
              data-testid="blog-detail-version"
              className="rounded bg-teal-50 px-2 py-0.5 font-mono text-xs text-teal-800"
            >
              {t.versionLockLabel}: v{post.version_lock}
            </span>
            <span
              className={`rounded px-2 py-0.5 font-mono text-xs ${
                post.is_published ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
              }`}
            >
              {post.is_published ? "Published" : "Draft"}
            </span>
            <span className="text-xs text-stone-500">{post.author_name}</span>
          </div>

          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <BookOpen className="h-6 w-6 text-teal-700" />
            {post.translations?.[locale]?.title?.trim() || post.title}
          </h1>

          <p className="text-sm leading-relaxed text-stone-700">
            {post.translations?.[locale]?.excerpt?.trim() || post.excerpt}
          </p>

          <dl className="grid gap-3 rounded-xl border border-stone-100 bg-stone-50 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                SEO Title
              </dt>
              <dd className="mt-1 text-xs font-medium text-stone-900">
                {post.translations?.[locale]?.seo_title?.trim() || post.seo_title}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                SEO Description
              </dt>
              <dd className="mt-1 text-xs text-stone-700">
                {post.translations?.[locale]?.seo_description?.trim() || post.seo_description}
              </dd>
            </div>
          </dl>

          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
              Markdown Body
            </h2>
            <pre className="whitespace-pre-wrap rounded-xl border border-stone-100 bg-stone-50 p-4 font-mono text-xs leading-relaxed text-stone-800">
              {post.translations?.[locale]?.content_md?.trim() || post.content_md}
            </pre>
          </div>

          <TranslationsPreviewCard
            translations={post.translations}
            fields={[
              { key: "title", label: "Title" },
              { key: "excerpt", label: "Excerpt" },
              { key: "content_md", label: "Content (Markdown)" },
              { key: "seo_title", label: t.seoTitleLabel },
              { key: "seo_description", label: t.seoDescLabel },
            ]}
          />
        </article>
      )}

      <ConfirmDangerModal
        open={confirmOpen}
        variant="danger"
        title={t.dangerDeleteTitle}
        description={post ? `${post.title} (/${post.slug}) — ${t.dangerDeleteDesc}` : ""}
        confirmLabel={t.actionDelete}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
