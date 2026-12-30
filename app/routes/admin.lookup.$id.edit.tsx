import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { LookupRecordFormView } from "~/domains/lookup/LookupRecordFormView";

export function meta() {
  return buildAdminSeoMeta("Edit Lookup Record");
}

export default function AdminLookupEditRoute() {
  return <LookupRecordFormView mode="edit" />;
}
