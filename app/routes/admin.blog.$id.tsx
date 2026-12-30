import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { BlogPostDetailView } from "~/domains/blog/BlogPostDetailView";

export function meta() {
  return buildAdminSeoMeta("Blog Post Detail");
}

export default function AdminBlogDetailRoute() {
  return <BlogPostDetailView />;
}
