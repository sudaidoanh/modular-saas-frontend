import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { TenantMessagesView } from "~/domains/messaging/TenantMessagesView";

export function meta() {
  return buildAdminSeoMeta("Messages & Support");
}

export default function AdminMessagesRoute() {
  return <TenantMessagesView />;
}
