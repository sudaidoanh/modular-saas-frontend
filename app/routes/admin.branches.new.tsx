import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { BranchFormView } from "~/domains/branches/BranchFormView";

export function meta() {
  return buildAdminSeoMeta("New Branch");
}

export default function AdminBranchNewRoute() {
  return <BranchFormView mode="create" />;
}
