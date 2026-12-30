import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Archive, Building2, Eye, MapPin, Pencil, Plus } from "lucide-react";
import { branchesApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  CRUD_ROUTES,
  PAGINATION,
  PAGINATION_LIMITS,
  PERMISSIONS,
  adminBranchDetailPath,
  adminBranchEditPath,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { PaginationBar } from "~/core/ui/PaginationBar";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BranchesAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.BRANCHES_MANAGE);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [totalBranches, setTotalBranches] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [archiveTarget, setArchiveTarget] = useState<Branch | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    const res = await branchesApi.listPaginated(token, { page, pageSize });
    setBranches(res.items);
    setTotalBranches(res.total);
  }, [token, page, pageSize]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function confirmArchive() {
    if (!token || !archiveTarget) return;
    setArchiving(true);
    setError("");
    try {
      await branchesApi.archive(token, archiveTarget.id);
      setArchiveTarget(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to archive branch");
      setArchiveTarget(null);
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.branchesTitle}</h1>
          <p className="text-xs text-stone-500">{t.branchesSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-mono text-xs text-stone-700">
            quota: {totalBranches} / {dashboard.company.max_branches} ({dashboard.company.plan_code}
            )
          </span>
          {canManage && (
            <Link
              to={CRUD_ROUTES.ADMIN_BRANCH_NEW}
              data-testid="new-branch-link"
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" /> {t.newBranchBtn}
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {branches.map((branch) => (
          <div
            key={branch.id}
            data-testid={`branch-card-${branch.id}`}
            className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-teal-800">{branch.code}</span>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                    v{branch.version_lock}
                  </span>
                  <span
                    data-testid={`branch-status-${branch.id}`}
                    className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                      branch.is_active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-stone-100 text-stone-500"
                    }`}
                  >
                    {branch.is_active ? t.statusActive : t.statusArchived}
                  </span>
                  {branch.is_headquarters && (
                    <span className="rounded bg-stone-900 px-2 py-0.5 font-mono text-[10px] text-white">
                      HQ
                    </span>
                  )}
                </div>
              </div>

              <h3 className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                <Building2 className="h-4 w-4 text-stone-400" />
                {branch.name}
              </h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-stone-600">
                <MapPin className="h-3.5 w-3.5 text-stone-400" />
                {branch.city} — {branch.address}
              </p>
              <p className="mt-2 text-xs text-stone-500">Manager: {branch.manager_name || "—"}</p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
              <Link
                to={adminBranchDetailPath(branch.id)}
                data-testid={`view-branch-${branch.id}`}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
              >
                <Eye className="h-3 w-3" /> {t.viewDetail}
              </Link>
              {canManage && (
                <>
                  <Link
                    to={adminBranchEditPath(branch.id)}
                    data-testid={`edit-branch-${branch.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <Pencil className="h-3 w-3" /> {t.actionEdit}
                  </Link>
                  {!branch.is_headquarters && branch.is_active && (
                    <button
                      type="button"
                      data-testid={`archive-branch-${branch.id}`}
                      onClick={() => setArchiveTarget(branch)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                    >
                      <Archive className="h-3 w-3" /> {t.actionArchive}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={totalBranches}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      <ConfirmDangerModal
        open={archiveTarget !== null}
        variant="warning"
        title={t.dangerArchiveTitle}
        description={
          archiveTarget
            ? `${archiveTarget.name} (${archiveTarget.code}) — ${t.dangerArchiveDesc}`
            : ""
        }
        confirmLabel={t.actionArchive}
        loading={archiving}
        onConfirm={confirmArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
