import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, BookOpen, Check, Database, Lock, SearchCheck } from "lucide-react";
import { APP_ROUTES, MODULE_KEYS, PAGINATION } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { HomepageBlock, PortalBundle } from "~/core/schemas";
import { formatMoney, resolveBlogCoverImage } from "~/core/tenant/tenantHost";

interface StorefrontEditorialSectionProps {
  bundle: PortalBundle;
  modules: Set<string>;
  editorial: HomepageBlock | undefined;
  accent: string;
  unlockedLookup: Record<string, Record<string, unknown>>;
  lookupBusy: string;
  onUnlockLookup: (recordCode: string) => void;
}

export function StorefrontEditorialSection({
  bundle,
  modules,
  editorial,
  accent,
  unlockedLookup,
  lookupBusy,
  onUnlockLookup,
}: StorefrontEditorialSectionProps) {
  const { t } = useLocale();
  const [blogPage, setBlogPage] = useState(1);

  const blogPageSize = PAGINATION.STOREFRONT_BLOG_PAGE_SIZE;
  const totalBlogPages = Math.max(1, Math.ceil(bundle.blog_posts.length / blogPageSize));
  const safeBlogPage = Math.min(blogPage, totalBlogPages);
  const paginatedPosts = useMemo(
    () => bundle.blog_posts.slice((safeBlogPage - 1) * blogPageSize, safeBlogPage * blogPageSize),
    [bundle.blog_posts, safeBlogPage, blogPageSize]
  );

  return (
    <>
      {modules.has(MODULE_KEYS.LOOKUP) && bundle.lookup_records.length > 0 && (
        <section id="lookup" className="space-y-4">
          <div className="flex items-center gap-2">
            <SearchCheck className="h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <h2 className="text-xl font-bold text-stone-900">{t.lookupPublicTitle}</h2>
              <p className="text-xs text-stone-500">{t.lookupPublicSubtitle}</p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {bundle.lookup_records.map((rec) => {
              const unlocked = unlockedLookup[rec.record_code];
              return (
                <div
                  key={rec.record_code}
                  className="min-w-0 rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-teal-800">
                      {rec.record_code}
                    </span>
                    <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-700">
                      {rec.category} · {rec.status_badge}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-stone-900">{rec.subject_name}</h3>
                  <p className="mt-1 text-xs text-stone-600">{rec.summary}</p>
                  {unlocked ? (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                      <p className="mb-1 text-[11px] font-semibold text-emerald-900">
                        {t.lookupUnlockedBadge}
                      </p>
                      <pre className="overflow-x-auto font-mono text-[11px] text-emerald-950">
                        {JSON.stringify(unlocked, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-stone-800">
                        <Lock className="h-3.5 w-3.5 text-stone-400" />
                        {formatMoney(rec.query_fee_cents)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUnlockLookup(rec.record_code)}
                        disabled={lookupBusy === rec.record_code}
                        className="whitespace-nowrap rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                      >
                        {t.lookupUnlockBtn}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {modules.has(MODULE_KEYS.BLOG) && bundle.blog_posts.length > 0 && (
        <section id="blog" className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <h2 className="text-xl font-bold text-stone-900">{t.blogPublicTitle}</h2>
              <p className="text-xs text-stone-500">{t.blogPublicSubtitle}</p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {paginatedPosts.map((post) => {
              const coverImg = resolveBlogCoverImage(
                post.cover_image_url,
                post.slug,
                bundle.company.industry
              );
              const postHref = `${APP_ROUTES.BLOG_BASE}/${encodeURIComponent(post.slug)}`;
              return (
                <article
                  key={post.id}
                  className="group flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs"
                >
                  <Link
                    to={postHref}
                    className="block overflow-hidden border-b border-stone-100 bg-stone-100"
                  >
                    <img
                      src={coverImg}
                      alt={post.title}
                      className="aspect-video w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      loading="lazy"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="truncate font-mono text-[11px] text-stone-500">
                        /{post.slug} · {post.author_name}
                      </p>
                      <h3 className="mt-1.5 text-base font-semibold text-stone-900">
                        <Link to={postHref} className="hover:underline">
                          {post.title}
                        </Link>
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-stone-600">{post.excerpt}</p>
                    </div>
                    <div className="mt-4 border-t border-stone-100 pt-3">
                      <Link
                        to={postHref}
                        className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                        style={{ color: accent }}
                      >
                        {t.readArticleBtn}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalBlogPages > 1 && (
            <div
              data-testid="blog-pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-600"
            >
              <span>
                {t.paginationPage} <strong className="text-stone-900">{safeBlogPage}</strong> /{" "}
                {totalBlogPages} · {t.paginationTotal}:{" "}
                <strong className="text-stone-900">{bundle.blog_posts.length}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBlogPage((prev) => Math.max(1, prev - 1))}
                  disabled={safeBlogPage <= 1}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40"
                >
                  {t.paginationPrev}
                </button>
                <button
                  type="button"
                  onClick={() => setBlogPage((prev) => Math.min(totalBlogPages, prev + 1))}
                  disabled={safeBlogPage >= totalBlogPages}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40"
                >
                  {t.paginationNext}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {editorial && (
        <section
          id="story"
          className="rounded-2xl border border-stone-200 bg-stone-900 p-6 text-stone-100 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h3 className="text-lg font-semibold">{editorial.title}</h3>
              <p className="text-sm text-stone-300">{editorial.subtitle}</p>
            </div>
            <div className="max-w-full overflow-x-auto rounded-lg border border-stone-700 bg-stone-800/80 px-4 py-3 font-mono text-xs text-stone-200">
              <div className="flex items-center gap-2">
                <Database className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                <span>{bundle.company.schema_name}</span>
              </div>
              <div className="mt-1 flex items-center gap-2 text-stone-400">
                <Check className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                <span>cloud={bundle.cloud_provider} · SSR SEO</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
