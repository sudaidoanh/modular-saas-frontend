import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { OrdersAdminView } from "~/domains/ordering/OrdersAdminView";

export function meta() {
  return buildAdminSeoMeta("Orders");
}

export default function AdminOrdersRoute() {
  return <OrdersAdminView />;
}
