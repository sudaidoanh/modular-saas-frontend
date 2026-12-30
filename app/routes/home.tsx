import { useLoaderData, type LoaderFunctionArgs, type MetaArgs } from "react-router";
import { platformApi, portalApi } from "~/core/api/domainApis";
import type { DirectoryResponse, PortalBundle } from "~/core/schemas";
import { buildHomeSeoMeta } from "~/core/seo/buildMeta";
import {
  detectHostModeFromHost,
  readLocaleFromRequest,
  type HostMode,
} from "~/core/tenant/tenantHost";
import { PlatformConsoleView } from "~/domains/platform/PlatformConsoleView";
import { PortalHubView } from "~/domains/portal/PortalHubView";
import { StorefrontView } from "~/domains/storefront/StorefrontView";

interface HomeLoaderData {
  hostMode: HostMode;
  directory: DirectoryResponse | null;
  portal: PortalBundle | null;
  locale: "en" | "vi";
}

export async function loader({ request }: LoaderFunctionArgs): Promise<HomeLoaderData> {
  const hostMode = detectHostModeFromHost(
    request.headers.get("x-forwarded-host") || request.headers.get("host")
  );
  const lang = readLocaleFromRequest(request);

  if (hostMode.kind === "company") {
    try {
      const portal = await portalApi.getBundle({ companySlug: hostMode.slug, lang });
      return { hostMode, directory: null, portal, locale: lang };
    } catch {
      return { hostMode, directory: null, portal: null, locale: lang };
    }
  }

  if (hostMode.kind === "hub") {
    try {
      const directory = await platformApi.directory();
      return { hostMode, directory, portal: null, locale: lang };
    } catch {
      return { hostMode, directory: null, portal: null, locale: lang };
    }
  }

  return { hostMode, directory: null, portal: null, locale: lang };
}

export function meta({ data }: MetaArgs<typeof loader>) {
  if (!data) {
    return buildHomeSeoMeta({ kind: "hub" }, null);
  }
  return buildHomeSeoMeta(data.hostMode, data.portal, data.locale);
}

export default function HomeRoute() {
  const { hostMode, directory, portal } = useLoaderData<typeof loader>();
  if (hostMode.kind === "platform") {
    return <PlatformConsoleView />;
  }
  if (hostMode.kind === "company") {
    return <StorefrontView initialBundle={portal} />;
  }
  return <PortalHubView initialDirectory={directory} />;
}
