import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { blogApi, portalApi } from "~/core/api/domainApis";
import { APP_ROUTES, PAGINATION, PAGINATION_LIMITS, SEO_DEFAULTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BlogPost, PortalBundle } from "~/core/schemas";
import { resolveBlogCoverImage } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { TenantPublicShell } from "./TenantPublicShell";

export interface PublicBlogListViewProps {
  initialPortal: PortalBundle | null;
  initialPosts: BlogPost[];
  initialTotal: number;
  initialQuery?: string;
  initialPage?: number;
  initialPageSize?: number;
}

export function PublicBlogListView({
  initialPortal,
  initialPosts,
  initialTotal,
  initialQuery = "",
  initialPage = 1,
  initialPageSize = PAGINATION.STOREFRONT_BLOG_PAGE_SIZE,
}: PublicBlogListViewProps) {
  const { locale, t } = useLocale();
  const [portal, setPortal] = useState<PortalBundle | null>(initialPortal);
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts);
  const [total, setTotal] = useState<number>(initialTotal);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [page, setPage] = useState<number>(initialPage);
  const [pageSize, setPageSize] = useState<number>(initialPageSize);
  const [loading, setLoading] = useState(false);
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
    blogApi
      .listPublicPaginated(companySlug, {
        q: searchQuery.trim() || undefined,
        lang: locale,
        page,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setPosts(res.items);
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
  }, [companySlug, searchQuery, locale, page, pageSize]);

  useEffect(() => {
    if (loadedLocaleRef.current === locale || !companySlug) return;
    loadedLocaleRef.current = locale;
    let cancelled = false;
    portalApi
      .publicPortal(companySlug, locale)
      .then((next) => {
        if (!cancelled) setPortal(next);
      })
      .catch(() => {
        // Keep existing portal shell if background refresh fails
      });
    return () => {
      cancelled = true;
    };
  }, [locale, companySlug]);

  if (!portal) {
    return (
      <div className="mx-auto max-w-xl p-10">
        <div className="rounded-xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-600">
          {t.recordNotFound}
        </div>
      </div>
    );
  }

  const accent = portal.ui_config.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;

  return (
    <TenantPublicShell portal={portal} activePath={APP_ROUTES.PUBLIC_BLOG}>
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-stone-900">
                {t.publicBlogTitle}
              </h1>
              <p className="mt-0.5 text-xs text-stone-500">{t.publicBlogSubtitle}</p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder={t.publicBlogSearchPlaceholder}
              aria-label={t.publicBlogSearchPlaceholder}
              className="w-full rounded-full border border-stone-300 bg-white py-1.5 pr-3 pl-8 text-xs text-stone-800 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {posts.length === 0 ? (
          <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
            {loading ? t.loadingRecord : t.publicBlogEmpty}
          </div>
        ) : (
          <div
            className={`grid gap-5 md:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-70" : ""}`}
          >
            {posts.map((post) => {
              const coverImg = resolveBlogCoverImage(
                post.cover_image_url,
                post.slug,
                portal.company.industry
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
                      <h2 className="mt-1.5 text-base font-semibold text-stone-900">
                        <Link to={postHref} className="hover:underline">
                          {post.title}
                        </Link>
                      </h2>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-stone-600">
                        {post.excerpt}
                      </p>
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
      </section>
    </TenantPublicShell>
  );
}
