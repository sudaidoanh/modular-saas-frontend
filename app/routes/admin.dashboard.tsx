import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { DashboardView } from "~/domains/isolation/DashboardView";

export function meta() {
  return buildAdminSeoMeta("Dashboard");
}

export default function AdminDashboardRoute() {
  return <DashboardView />;
}
