import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { AdminShellView } from "~/domains/isolation/AdminShellView";

export function meta() {
  return buildAdminSeoMeta("Tenant Admin");
}

export default function AdminLayoutRoute() {
  return <AdminShellView />;
}
