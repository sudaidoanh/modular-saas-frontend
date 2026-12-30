import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { CatalogCategoryFormView } from "~/domains/catalog/CatalogCategoryFormView";

export function meta() {
  return buildAdminSeoMeta("Edit Category");
}

export default function AdminCatalogCategoryEditRoute() {
  return <CatalogCategoryFormView mode="edit" />;
}
