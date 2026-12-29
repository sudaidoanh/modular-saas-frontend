import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { BlogAdminView } from "~/domains/blog/BlogAdminView";

export function meta() {
  return buildAdminSeoMeta("Blog CMS");
}

export default function AdminBlogRoute() {
  return <BlogAdminView />;
}
