import { data, useLoaderData, type LoaderFunctionArgs, type MetaArgs } from "react-router";
import { publicSeoApi } from "~/core/api/domainApis";
import type { PublicProductDetail } from "~/core/schemas";
import { buildProductSeoMeta } from "~/core/seo/buildMeta";
import { detectHostModeFromHost } from "~/core/tenant/tenantHost";
import { ProductDetailView } from "~/domains/storefront/ProductDetailView";

interface ProductLoaderData {
  detail: PublicProductDetail | null;
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const hostMode = detectHostModeFromHost(
    request.headers.get("x-forwarded-host") || request.headers.get("host")
  );
  const sku = params.sku?.trim();

  if (hostMode.kind === "company" && sku) {
    try {
      const detail = await publicSeoApi.getProduct(sku, hostMode.slug);
      return data<ProductLoaderData>({ detail }, { status: 200 });
    } catch {
      return data<ProductLoaderData>({ detail: null }, { status: 404 });
    }
  }

  return data<ProductLoaderData>({ detail: null }, { status: 404 });
}

export function meta({ data }: MetaArgs<typeof loader>) {
  return buildProductSeoMeta(data?.detail ?? null);
}

export default function ProductDetailRoute() {
  const { detail } = useLoaderData<typeof loader>();
  return <ProductDetailView detail={detail} />;
}
