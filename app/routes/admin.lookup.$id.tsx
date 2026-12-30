import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { LookupRecordDetailView } from "~/domains/lookup/LookupRecordDetailView";

export function meta() {
  return buildAdminSeoMeta("Lookup Record Detail");
}

export default function AdminLookupDetailRoute() {
  return <LookupRecordDetailView />;
}
