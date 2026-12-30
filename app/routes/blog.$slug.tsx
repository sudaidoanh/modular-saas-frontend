import { data, useLoaderData, type LoaderFunctionArgs, type MetaArgs } from "react-router";
import { publicSeoApi } from "~/core/api/domainApis";
import type { PublicBlogDetail } from "~/core/schemas";
import { buildBlogSeoMeta } from "~/core/seo/buildMeta";
import { detectHostModeFromHost, readLocaleFromRequest } from "~/core/tenant/tenantHost";
import { BlogDetailView } from "~/domains/storefront/BlogDetailView";

interface BlogLoaderData {
  detail: PublicBlogDetail | null;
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
      const detail = await publicSeoApi.getBlogPost(slug, hostMode.slug, lang);
      return data<BlogLoaderData>({ detail, locale: lang }, { status: 200 });
    } catch {
      return data<BlogLoaderData>({ detail: null, locale: lang }, { status: 404 });
    }
  }

  return data<BlogLoaderData>({ detail: null, locale: lang }, { status: 404 });
}

export function meta({ data }: MetaArgs<typeof loader>) {
  return buildBlogSeoMeta(data?.detail ?? null, data?.locale);
}

export default function BlogDetailRoute() {
  const { detail } = useLoaderData<typeof loader>();
  return <BlogDetailView detail={detail} />;
}
