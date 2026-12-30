import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { InventoryAdjustView } from "~/domains/inventory/InventoryAdjustView";

export function meta() {
  return buildAdminSeoMeta("Adjust Branch Stock");
}

export default function AdminInventoryAdjustRoute() {
  return <InventoryAdjustView />;
}
