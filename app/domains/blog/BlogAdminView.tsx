import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { blogApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BlogPost } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface BlogPostDraft {
  title: string;
  excerpt: string;
  content_md: string;
  is_published: boolean;
}

export function BlogAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.BLOG_WRITE);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [contentMd, setContentMd] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<BlogPostDraft>({
    title: "",
    excerpt: "",
    content_md: "",
    is_published: true,
  });
  const [busyId, setBusyId] = useState<string | null>(null);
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

  function startEdit(post: BlogPost) {
    setError("");
    setEditingId(post.id);
    setEditDraft({
      title: post.title,
      excerpt: post.excerpt,
      content_md: post.content_md,
      is_published: post.is_published,
    });
  }

  async function onSaveEdit(e: React.FormEvent, postId: string) {
    e.preventDefault();
    if (!token) return;
    setBusyId(postId);
    setError("");
    try {
      await blogApi.updatePost(token, postId, {
        title: editDraft.title,
        excerpt: editDraft.excerpt,
        content_md: editDraft.content_md,
        is_published: editDraft.is_published,
      });
      setEditingId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update article");
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete(postId: string) {
    if (!token) return;
    setBusyId(postId);
    setError("");
    try {
      await blogApi.deletePost(token, postId);
      if (editingId === postId) setEditingId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete article");
    } finally {
      setBusyId(null);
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
        <div className={`space-y-3 ${canWrite ? "lg:col-span-7" : "lg:col-span-12"}`}>
          {posts.map((post) => {
            const isEditing = canWrite && editingId === post.id;
            const isBusy = busyId === post.id;

            return (
              <article
                key={post.id}
                className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-stone-500">
                  <span>/{post.slug}</span>
                  <div className="flex items-center gap-2">
                    <span
                      data-testid={`blog-status-${post.id}`}
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium ${
                        post.is_published
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {post.is_published ? "Published" : "Draft"}
                    </span>
                    <span>{post.author_name}</span>
                  </div>
                </div>

                {isEditing ? (
                  <form onSubmit={(e) => onSaveEdit(e, post.id)} className="mt-3 space-y-2.5">
                    <input
                      aria-label={`Edit title for ${post.slug}`}
                      value={editDraft.title}
                      onChange={(e) => setEditDraft((prev) => ({ ...prev, title: e.target.value }))}
                      required
                      className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                    />
                    <input
                      aria-label={`Edit excerpt for ${post.slug}`}
                      value={editDraft.excerpt}
                      onChange={(e) =>
                        setEditDraft((prev) => ({ ...prev, excerpt: e.target.value }))
                      }
                      required
                      className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                    />
                    <textarea
                      rows={4}
                      aria-label={`Edit content_md for ${post.slug}`}
                      value={editDraft.content_md}
                      onChange={(e) =>
                        setEditDraft((prev) => ({ ...prev, content_md: e.target.value }))
                      }
                      required
                      className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
                    />
                    <label className="flex items-center gap-2 text-xs text-stone-700">
                      <input
                        type="checkbox"
                        aria-label={`Published status for ${post.slug}`}
                        checked={editDraft.is_published}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, is_published: e.target.checked }))
                        }
                        className="rounded border-stone-300"
                      />
                      <span>Published</span>
                    </label>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="submit"
                        data-testid={`save-post-${post.id}`}
                        disabled={isBusy}
                        className="rounded-lg bg-stone-900 px-3 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                      >
                        {t.actionSave}
                      </button>
                      <button
                        type="button"
                        data-testid={`cancel-post-${post.id}`}
                        disabled={isBusy}
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-stone-300 px-3 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                      >
                        {t.actionCancel}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <h3 className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                      <BookOpen className="h-4 w-4 text-teal-700" />
                      {post.title}
                    </h3>
                    <p className="mt-1 text-xs text-stone-600">{post.excerpt}</p>
                    {canWrite && (
                      <div className="mt-3 flex items-center gap-2 border-t border-stone-100 pt-3">
                        <button
                          type="button"
                          data-testid={`edit-post-${post.id}`}
                          disabled={isBusy}
                          onClick={() => startEdit(post)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                        >
                          <Pencil className="h-3 w-3" /> {t.actionEdit}
                        </button>
                        <button
                          type="button"
                          data-testid={`delete-post-${post.id}`}
                          aria-label={`Delete article ${post.title}`}
                          disabled={isBusy}
                          onClick={() => onDelete(post.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" /> {t.actionDelete}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </article>
            );
          })}
        </div>

        {canWrite && (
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
        )}
      </div>
    </div>
  );
}
