import { useLoaderData, type LoaderFunctionArgs, type MetaArgs } from "react-router";
import { commerceApi, portalApi } from "~/core/api/domainApis";
import { PAGINATION, PAGINATION_LIMITS } from "~/core/constants";
import { en } from "~/core/i18n/en";
import { vi } from "~/core/i18n/vi";
import { buildPublicSectionSeoMeta } from "~/core/seo/buildMeta";
import { detectHostModeFromHost, readLocaleFromRequest } from "~/core/tenant/tenantHost";
import { PublicCatalogView } from "~/domains/storefront/PublicCatalogView";

export async function loader({ request }: LoaderFunctionArgs) {
  const hostMode = detectHostModeFromHost(
    request.headers.get("x-forwarded-host") || request.headers.get("host")
  );
  const locale = readLocaleFromRequest(request);
  const sp = new URL(request.url).searchParams;
  const q = sp.get("q")?.trim() || "";
  const category = sp.get("category")?.trim() || "";
  const branchId = sp.get("branch_id")?.trim() || "";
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
  const filters = { q, category, branchId, page, pageSize };

  if (hostMode.kind !== "company") {
    return { portal: null, items: [], total: 0, locale, filters };
  }
  try {
    const [portal, res] = await Promise.all([
      portalApi.publicPortal(hostMode.slug, locale),
      commerceApi.publicCatalog(hostMode.slug, {
        q: q || undefined,
        category: category || undefined,
        branchId: branchId || undefined,
        lang: locale,
        page,
        pageSize,
      }),
    ]);
    return { portal, items: res.items, total: res.total, locale, filters };
  } catch {
    return { portal: null, items: [], total: 0, locale, filters };
  }
}

export function meta({ data }: MetaArgs<typeof loader>) {
  const d = data?.locale === "vi" ? vi : en;
  const { publicCatalogTitle: title, publicCatalogSubtitle: desc } = d;
  return buildPublicSectionSeoMeta(data?.portal ?? null, title, desc, data?.locale);
}

export default function PublicCatalogRoute() {
  const { portal, items, total, filters: f } = useLoaderData<typeof loader>();
  return (
    <PublicCatalogView
      initialPortal={portal}
      initialItems={items}
      initialTotal={total}
      initialQuery={f.q}
      initialCategory={f.category}
      initialBranchId={f.branchId}
      initialPage={f.page}
      initialPageSize={f.pageSize}
    />
  );
}
