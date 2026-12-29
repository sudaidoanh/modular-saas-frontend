import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { BookOpen, Plus } from "lucide-react";
import { blogApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BlogPost } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BlogAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { reloadDashboard } = useOutletContext<AdminOutletContext>();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [contentMd, setContentMd] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setPosts(await blogApi.listAdmin(token));
  }, [token]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    try {
      await blogApi.createPost(token, {
        slug,
        title,
        excerpt,
        content_md: contentMd,
        seo_title: title,
        seo_description: excerpt,
      });
      setTitle("");
      setSlug("");
      setExcerpt("");
      setContentMd("");
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Publish failed");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{t.blogAdminTitle}</h1>
        <p className="text-xs text-stone-500">{t.blogAdminSubtitle}</p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between font-mono text-[11px] text-stone-500">
                <span>/{post.slug}</span>
                <span>{post.author_name}</span>
              </div>
              <h3 className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                <BookOpen className="h-4 w-4 text-teal-700" />
                {post.title}
              </h3>
              <p className="mt-1 text-xs text-stone-600">{post.excerpt}</p>
            </article>
          ))}
        </div>

        <form
          onSubmit={onCreate}
          className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-5"
        >
          <h2 className="text-sm font-semibold text-stone-900">{t.blogCreatePost}</h2>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSlug(
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/(^-|-$)/g, "")
              );
            }}
            placeholder="Article Title"
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="article-slug"
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
          />
          <input
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Short SEO excerpt"
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
          <textarea
            rows={4}
            value={contentMd}
            onChange={(e) => setContentMd(e.target.value)}
            placeholder="Markdown content..."
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
          />
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> {t.blogCreatePost}
          </button>
        </form>
      </div>
    </div>
  );
}
