import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { AuditOutboxView } from "~/domains/audit/AuditOutboxView";

export function meta() {
  return buildAdminSeoMeta("Audit & Outbox");
}

export default function AdminAuditRoute() {
  return <AuditOutboxView />;
}
