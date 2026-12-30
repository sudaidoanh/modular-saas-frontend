import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { BlogPostFormView } from "~/domains/blog/BlogPostFormView";

export function meta() {
  return buildAdminSeoMeta("New Blog Post");
}

export default function AdminBlogNewRoute() {
  return <BlogPostFormView mode="create" />;
}
