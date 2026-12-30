import { data, useLoaderData, type LoaderFunctionArgs, type MetaArgs } from "react-router";
import { publicSeoApi } from "~/core/api/domainApis";
import type { PublicProductDetail } from "~/core/schemas";
import { buildProductSeoMeta } from "~/core/seo/buildMeta";
import { detectHostModeFromHost, readLocaleFromRequest } from "~/core/tenant/tenantHost";
import { ProductDetailView } from "~/domains/storefront/ProductDetailView";

interface ProductLoaderData {
  detail: PublicProductDetail | null;
  locale: "en" | "vi";
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const hostMode = detectHostModeFromHost(
    request.headers.get("x-forwarded-host") || request.headers.get("host")
  );
  const lang = readLocaleFromRequest(request);
  const sku = params.sku?.trim();

  if (hostMode.kind === "company" && sku) {
    try {
      const detail = await publicSeoApi.getProduct(sku, hostMode.slug, lang);
      return data<ProductLoaderData>({ detail, locale: lang }, { status: 200 });
    } catch {
      return data<ProductLoaderData>({ detail: null, locale: lang }, { status: 404 });
    }
  }

  return data<ProductLoaderData>({ detail: null, locale: lang }, { status: 404 });
}

export function meta({ data }: MetaArgs<typeof loader>) {
  return buildProductSeoMeta(data?.detail ?? null, data?.locale);
}

export default function ProductDetailRoute() {
  const { detail } = useLoaderData<typeof loader>();
  return <ProductDetailView detail={detail} />;
}
