import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { blogApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  CRUD_ROUTES,
  CURATED_IMAGES,
  PAGINATION,
  PAGINATION_LIMITS,
  PERMISSIONS,
  adminBlogDetailPath,
  adminBlogEditPath,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BlogPost } from "~/core/schemas";
import { resolveAssetUrl } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { PaginationBar } from "~/core/ui/PaginationBar";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BlogAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.BLOG_WRITE);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [totalPosts, setTotalPosts] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    const res = await blogApi.listAdminPaginated(token, { page, pageSize });
    setPosts(res.items);
    setTotalPosts(res.total);
  }, [token, page, pageSize]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError("");
    try {
      await blogApi.deletePost(token, deleteTarget.id);
      setDeleteTarget(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete article");
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.blogAdminTitle}</h1>
          <p className="text-xs text-stone-500">{t.blogAdminSubtitle}</p>
        </div>
        {canWrite && (
          <Link
            to={CRUD_ROUTES.ADMIN_BLOG_NEW}
            data-testid="new-post-link"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-3.5 w-3.5" /> {t.newPostBtn}
          </Link>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Cover</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Title</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Slug</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Status</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Version</th>
              <th className="whitespace-nowrap px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {posts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                  —
                </td>
              </tr>
            ) : (
              posts.map((post) => {
                const isBusy = busyId === post.id;
                const coverSrc =
                  resolveAssetUrl(post.cover_image_url) ?? CURATED_IMAGES.BLOG_RETAIL;

                return (
                  <tr key={post.id} data-testid={`blog-row-${post.id}`}>
                    <td className="px-4 py-3">
                      <img
                        src={coverSrc}
                        alt={post.title}
                        width={48}
                        height={32}
                        className="h-8 w-12 rounded border border-stone-200 bg-stone-50 object-cover"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-900">{post.title}</p>
                      <p className="text-[11px] text-stone-500">{post.author_name}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-stone-600">
                      /{post.slug}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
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
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        data-testid={`blog-version-${post.id}`}
                        className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] text-teal-800"
                      >
                        v{post.version_lock}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={adminBlogDetailPath(post.id)}
                          data-testid={`view-post-${post.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          <Eye className="h-3 w-3" /> {t.viewDetail}
                        </Link>
                        {canWrite && (
                          <>
                            <Link
                              to={adminBlogEditPath(post.id)}
                              data-testid={`edit-post-${post.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                            >
                              <Pencil className="h-3 w-3" /> {t.editRecord}
                            </Link>
                            <button
                              type="button"
                              data-testid={`delete-post-${post.id}`}
                              aria-label={`Delete article ${post.title}`}
                              disabled={isBusy}
                              onClick={() => setDeleteTarget(post)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              <Trash2 className="h-3 w-3" /> {t.actionDelete}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={totalPosts}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      <ConfirmDangerModal
        open={deleteTarget !== null}
        variant="danger"
        title={t.dangerDeleteTitle}
        description={
          deleteTarget
            ? `${deleteTarget.title} (/${deleteTarget.slug}) — ${t.dangerDeleteDesc}`
            : ""
        }
        confirmLabel={t.actionDelete}
        loading={busyId !== null}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
