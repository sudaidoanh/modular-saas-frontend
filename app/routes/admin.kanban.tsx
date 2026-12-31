import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { TenantKanbanView } from "~/domains/kanban/TenantKanbanView";

export function meta() {
  return buildAdminSeoMeta("Task Board");
}

export default function AdminKanbanRoute() {
  return <TenantKanbanView />;
}
