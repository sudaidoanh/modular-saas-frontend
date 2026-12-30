import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { MaintenanceTraceView } from "~/domains/maintenance/MaintenanceTraceView";

export function meta() {
  return buildAdminSeoMeta("Trace & Maintain");
}

export default function AdminMaintenanceRoute() {
  return <MaintenanceTraceView />;
}
