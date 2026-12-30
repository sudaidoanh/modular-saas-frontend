import { SEO_DEFAULTS } from "~/core/constants";
import { SandboxCheckoutView } from "~/domains/payments/SandboxCheckoutView";

export function meta() {
  return [
    { title: `Sandbox Checkout — ${SEO_DEFAULTS.SITE_NAME}` },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

export default function CheckoutRoute() {
  return <SandboxCheckoutView />;
}
