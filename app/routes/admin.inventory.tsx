import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { InventoryAdminView } from "~/domains/inventory/InventoryAdminView";

export function meta() {
  return buildAdminSeoMeta("Inventory & Transfers");
}

export default function AdminInventoryRoute() {
  return <InventoryAdminView />;
}
