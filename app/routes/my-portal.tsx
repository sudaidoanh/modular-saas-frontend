import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { portalApi } from "~/core/api/domainApis";
import { SEO_DEFAULTS } from "~/core/constants";
import type { PortalBundle } from "~/core/schemas";
import { detectHostModeFromHost, readLocaleFromRequest } from "~/core/tenant/tenantHost";
import { CustomerPortalView } from "~/domains/customer_portal/CustomerPortalView";

export async function loader({ request }: LoaderFunctionArgs) {
  const hostMode = detectHostModeFromHost(
    request.headers.get("x-forwarded-host") || request.headers.get("host")
  );
  const lang = readLocaleFromRequest(request);
  let portal: PortalBundle | null = null;
  if (hostMode.kind === "company") {
    try {
      portal = await portalApi.publicPortal(hostMode.slug, lang);
    } catch {
      portal = null;
    }
  }
  return { portal };
}

export function meta() {
  return [
    { title: `Customer Portal — ${SEO_DEFAULTS.SITE_NAME}` },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

export default function MyPortalRoute() {
  const { portal } = useLoaderData<typeof loader>();
  return <CustomerPortalView initialPortal={portal} />;
}
