import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { LookupRecordFormView } from "~/domains/lookup/LookupRecordFormView";

export function meta() {
  return buildAdminSeoMeta("New Lookup Record");
}

export default function AdminLookupNewRoute() {
  return <LookupRecordFormView mode="create" />;
}
