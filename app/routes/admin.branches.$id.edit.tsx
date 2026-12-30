import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { BranchFormView } from "~/domains/branches/BranchFormView";

export function meta() {
  return buildAdminSeoMeta("Edit Branch");
}

export default function AdminBranchEditRoute() {
  return <BranchFormView mode="edit" />;
}
