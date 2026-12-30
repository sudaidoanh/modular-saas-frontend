import { BookOpen, Calendar, User, UserCheck } from "lucide-react";
import { Link } from "react-router";
import { APP_ROUTES, SEO_DEFAULTS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PublicBlogDetail } from "~/core/schemas";
import { isSafeAssetUrl, resolveBlogCoverImage } from "~/core/tenant/tenantHost";

export function BlogDetailView({ detail }: { detail: PublicBlogDetail | null }) {
  const { t } = useLocale();

  if (!detail) {
    return (
      <div className="min-h-screen overflow-x-clip bg-stone-50 px-4 py-16 text-stone-900 sm:px-6">
        <div className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-xs">
          <BookOpen className="mx-auto h-10 w-10 text-stone-400" />
          <h1 className="mt-4 text-xl font-bold text-stone-900">{t.articleNotFoundTitle}</h1>
          <p className="mt-2 text-sm text-stone-600">{t.articleNotFoundDesc}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to={APP_ROUTES.HOME}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              {t.backToPortal}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { company, ui_config: ui, post } = detail;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const rawCoverUrl = post.cover_image_url?.trim() || "";
  const safeCoverUrl = rawCoverUrl
    ? isSafeAssetUrl(rawCoverUrl)
      ? rawCoverUrl
      : null
    : resolveBlogCoverImage(null, post.slug, company.industry);
  const publishedDate = post.published_at ? new Date(post.published_at) : null;
  const formattedDate =
    publishedDate && !Number.isNaN(publishedDate.getTime())
      ? publishedDate.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : post.published_at;

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-20 max-w-full overflow-x-clip border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Link
                  to={APP_ROUTES.HOME}
                  className="truncate text-base font-bold tracking-tight text-stone-900 hover:underline"
                >
                  {ui.brand_name}
                </Link>
                <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-stone-600">
                  {company.plan_code}
                </span>
              </div>
              <p className="truncate font-mono text-[11px] text-stone-500">
                {company.slug}
                {SUBDOMAINS.LOCALHOST_SUFFIX} · {company.schema_name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher />
            <Link
              to={APP_ROUTES.MY_PORTAL}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" />
              {t.myPortalLink}
            </Link>
            <Link
              to={APP_ROUTES.HOME}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              {t.backToPortal}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500"
        >
          <Link to={APP_ROUTES.HOME} className="font-medium text-stone-700 hover:underline">
            {ui.brand_name}
          </Link>
          <span>/</span>
          <span>{t.blogPublicTitle}</span>
          <span>/</span>
          <span className="break-all font-mono text-stone-900">{post.slug}</span>
        </nav>

        <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-8 md:p-10">
          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 sm:gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-stone-700">
              <User className="h-3.5 w-3.5 shrink-0" />
              {post.author_name}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <time dateTime={post.published_at}>{formattedDate}</time>
            </span>
            <span className="break-all font-mono text-stone-400">/{post.slug}</span>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-stone-900 md:text-3xl">
            {post.title}
          </h1>

          {safeCoverUrl && (
            <div className="mt-6 overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
              <img
                src={safeCoverUrl}
                alt={post.title}
                className="aspect-video max-h-80 w-full object-cover"
              />
            </div>
          )}

          {post.excerpt && (
            <p className="mt-4 border-l-2 border-stone-300 pl-4 text-sm italic text-stone-600">
              {post.excerpt}
            </p>
          )}

          <div className="mt-8 break-words border-t border-stone-100 pt-6 text-sm leading-7 whitespace-pre-wrap text-stone-800">
            {post.content_md}
          </div>

          <div className="mt-10 border-t border-stone-100 pt-6">
            <Link
              to={APP_ROUTES.HOME}
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: accent }}
            >
              {t.backToPortal}
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
