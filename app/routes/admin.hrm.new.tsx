import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { HrmEmployeeFormView } from "~/domains/hrm/HrmEmployeeFormView";

export function meta() {
  return buildAdminSeoMeta("New Employee");
}

export default function AdminHrmNewRoute() {
  return <HrmEmployeeFormView mode="create" />;
}
