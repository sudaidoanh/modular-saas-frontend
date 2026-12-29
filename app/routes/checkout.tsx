import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { SandboxCheckoutView } from "~/domains/payments/SandboxCheckoutView";

export function meta() {
  return buildAdminSeoMeta("Sandbox Checkout");
}

export default function CheckoutRoute() {
  return <SandboxCheckoutView />;
}
