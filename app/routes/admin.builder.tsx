import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { LayoutBuilderView } from "~/domains/layout_builder/LayoutBuilderView";

export function meta() {
  return buildAdminSeoMeta("Storefront & SEO Builder");
}

export default function AdminBuilderRoute() {
  return <LayoutBuilderView />;
}
