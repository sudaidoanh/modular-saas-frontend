import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { CatalogCategoryFormView } from "~/domains/catalog/CatalogCategoryFormView";

export function meta() {
  return buildAdminSeoMeta("New Category");
}

export default function AdminCatalogCategoryNewRoute() {
  return <CatalogCategoryFormView mode="create" />;
}
