import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { CatalogProductFormView } from "~/domains/catalog/CatalogProductFormView";

export function meta() {
  return buildAdminSeoMeta("Edit Product");
}

export default function AdminCatalogEditRoute() {
  return <CatalogProductFormView mode="edit" />;
}
