import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { CatalogAdminView } from "~/domains/catalog/CatalogAdminView";

export function meta() {
  return buildAdminSeoMeta("Catalog");
}

export default function AdminCatalogRoute() {
  return <CatalogAdminView />;
}
