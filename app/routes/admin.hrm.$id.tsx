import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { HrmEmployeeDetailView } from "~/domains/hrm/HrmEmployeeDetailView";

export function meta() {
  return buildAdminSeoMeta("Employee Detail");
}

export default function AdminHrmDetailRoute() {
  return <HrmEmployeeDetailView />;
}
