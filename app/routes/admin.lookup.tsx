import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { LookupAdminView } from "~/domains/lookup/LookupAdminView";

export function meta() {
  return buildAdminSeoMeta("Paid Lookup");
}

export default function AdminLookupRoute() {
  return <LookupAdminView />;
}
