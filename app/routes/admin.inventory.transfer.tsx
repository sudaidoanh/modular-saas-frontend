import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { InventoryTransferView } from "~/domains/inventory/InventoryTransferView";

export function meta() {
  return buildAdminSeoMeta("Stock Transfer");
}

export default function AdminInventoryTransferRoute() {
  return <InventoryTransferView />;
}
