import { data, useLoaderData, type LoaderFunctionArgs, type MetaArgs } from "react-router";
import { publicSeoApi } from "~/core/api/domainApis";
import type { PublicCustomPage } from "~/core/schemas";
import { buildCustomPageSeoMeta } from "~/core/seo/buildMeta";
import { detectHostModeFromHost, readLocaleFromRequest } from "~/core/tenant/tenantHost";
import { CustomPageView } from "~/domains/storefront/CustomPageView";

interface CustomPageLoaderData {
  detail: PublicCustomPage | null;
  locale: "en" | "vi";
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const hostMode = detectHostModeFromHost(
    request.headers.get("x-forwarded-host") || request.headers.get("host")
  );
  const lang = readLocaleFromRequest(request);
  const slug = params.slug?.trim();

  if (hostMode.kind === "company" && slug) {
    try {
      const detail = await publicSeoApi.getCustomPage(slug, hostMode.slug, lang);
      return data<CustomPageLoaderData>({ detail, locale: lang }, { status: 200 });
    } catch {
      return data<CustomPageLoaderData>({ detail: null, locale: lang }, { status: 404 });
    }
  }

  return data<CustomPageLoaderData>({ detail: null, locale: lang }, { status: 404 });
}

export function meta({ data }: MetaArgs<typeof loader>) {
  return buildCustomPageSeoMeta(data?.detail ?? null, data?.locale);
}

export default function CustomPageRoute() {
  const { detail } = useLoaderData<typeof loader>();
  return <CustomPageView detail={detail} />;
}
