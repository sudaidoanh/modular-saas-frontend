import { SEO_DEFAULTS } from "~/core/constants";
import { CustomerPortalView } from "~/domains/customer_portal/CustomerPortalView";

export function meta() {
  return [
    { title: `Customer Portal — ${SEO_DEFAULTS.SITE_NAME}` },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

export default function MyPortalRoute() {
  return <CustomerPortalView />;
}
