import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { OrderDetailView } from "~/domains/ordering/OrderDetailView";

export function meta() {
  return buildAdminSeoMeta("Order Detail");
}

export default function AdminOrderDetailRoute() {
  return <OrderDetailView />;
}
