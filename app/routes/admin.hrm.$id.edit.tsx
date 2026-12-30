import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { HrmEmployeeFormView } from "~/domains/hrm/HrmEmployeeFormView";

export function meta() {
  return buildAdminSeoMeta("Edit Employee");
}

export default function AdminHrmEditRoute() {
  return <HrmEmployeeFormView mode="edit" />;
}
