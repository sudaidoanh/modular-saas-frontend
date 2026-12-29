import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { BranchesAdminView } from "~/domains/branches/BranchesAdminView";

export function meta() {
  return buildAdminSeoMeta("Branches");
}

export default function AdminBranchesRoute() {
  return <BranchesAdminView />;
}
