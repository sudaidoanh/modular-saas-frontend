import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { CatalogProductDetailView } from "~/domains/catalog/CatalogProductDetailView";

export function meta() {
  return buildAdminSeoMeta("Product Detail");
}

export default function AdminCatalogDetailRoute() {
  return <CatalogProductDetailView />;
}
