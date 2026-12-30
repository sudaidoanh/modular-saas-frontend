import { useLoaderData, type LoaderFunctionArgs, type MetaArgs } from "react-router";
import { lookupApi, portalApi } from "~/core/api/domainApis";
import { PAGINATION, PAGINATION_LIMITS } from "~/core/constants";
import { en } from "~/core/i18n/en";
import { vi } from "~/core/i18n/vi";
import { buildPublicSectionSeoMeta } from "~/core/seo/buildMeta";
import { detectHostModeFromHost, readLocaleFromRequest } from "~/core/tenant/tenantHost";
import { PublicLookupView } from "~/domains/storefront/PublicLookupView";

export async function loader({ request }: LoaderFunctionArgs) {
  const hostMode = detectHostModeFromHost(
    request.headers.get("x-forwarded-host") || request.headers.get("host")
  );
  const locale = readLocaleFromRequest(request);
  const sp = new URL(request.url).searchParams;
  const q = sp.get("q")?.trim() || "";
  const category = sp.get("category")?.trim() || "";
  const rawPage = Number(sp.get("page"));
  const page = Math.min(
    PAGINATION_LIMITS.MAX_PAGE,
    Math.max(1, Number.isFinite(rawPage) ? Math.trunc(rawPage) || 1 : 1)
  );
  const rawPageSize = Number(sp.get("page_size"));
  const pageSize = Math.min(
    PAGINATION_LIMITS.MAX_PAGE_SIZE,
    Math.max(
      1,
      Number.isFinite(rawPageSize)
        ? Math.trunc(rawPageSize) || PAGINATION.STOREFRONT_PRODUCTS_PAGE_SIZE
        : PAGINATION.STOREFRONT_PRODUCTS_PAGE_SIZE
    )
  );
  const filters = { q, category, page, pageSize };

  if (hostMode.kind !== "company") {
    return { portal: null, records: [], total: 0, locale, filters };
  }
  try {
    const [portal, res] = await Promise.all([
      portalApi.publicPortal(hostMode.slug, locale),
      lookupApi.listPublicPaginated(hostMode.slug, {
        q: q || undefined,
        category: category || undefined,
        lang: locale,
        page,
        pageSize,
      }),
    ]);
    return { portal, records: res.items, total: res.total, locale, filters };
  } catch {
    return { portal: null, records: [], total: 0, locale, filters };
  }
}

export function meta({ data }: MetaArgs<typeof loader>) {
  const d = data?.locale === "vi" ? vi : en;
  const { publicLookupTitle: title, publicLookupSubtitle: desc } = d;
  return buildPublicSectionSeoMeta(data?.portal ?? null, title, desc, data?.locale);
}

export default function PublicLookupRoute() {
  const { portal, records, total, filters: f } = useLoaderData<typeof loader>();
  return (
    <PublicLookupView
      initialPortal={portal}
      initialRecords={records}
      initialTotal={total}
      initialQuery={f.q}
      initialCategory={f.category}
      initialPage={f.page}
      initialPageSize={f.pageSize}
    />
  );
}
