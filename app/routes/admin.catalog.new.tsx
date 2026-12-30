import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { CatalogProductFormView } from "~/domains/catalog/CatalogProductFormView";

export function meta() {
  return buildAdminSeoMeta("New Product");
}

export default function AdminCatalogNewRoute() {
  return <CatalogProductFormView mode="create" />;
}
