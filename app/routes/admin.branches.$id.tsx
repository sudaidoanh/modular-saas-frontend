import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { BranchDetailView } from "~/domains/branches/BranchDetailView";

export function meta() {
  return buildAdminSeoMeta("Branch Detail");
}

export default function AdminBranchDetailRoute() {
  return <BranchDetailView />;
}
