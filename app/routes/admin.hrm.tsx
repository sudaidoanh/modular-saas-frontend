import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { HrmAdminView } from "~/domains/hrm/HrmAdminView";

export function meta() {
  return buildAdminSeoMeta("HRM & Staff");
}

export default function AdminHrmRoute() {
  return <HrmAdminView />;
}
