import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { BillingSubscriptionView } from "~/domains/billing/BillingSubscriptionView";

export function meta() {
  return buildAdminSeoMeta("Plan & 1% Billing");
}

export default function AdminBillingRoute() {
  return <BillingSubscriptionView />;
}
