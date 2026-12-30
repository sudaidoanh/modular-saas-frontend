import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { BlogPostFormView } from "~/domains/blog/BlogPostFormView";

export function meta() {
  return buildAdminSeoMeta("Edit Blog Post");
}

export default function AdminBlogEditRoute() {
  return <BlogPostFormView mode="edit" />;
}
