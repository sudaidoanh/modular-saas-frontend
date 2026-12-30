import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { lookupApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  CRUD_ROUTES,
  PAGINATION,
  PAGINATION_LIMITS,
  PERMISSIONS,
  adminLookupDetailPath,
  adminLookupEditPath,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { LookupAdminRecord } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { PaginationBar } from "~/core/ui/PaginationBar";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function LookupAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.LOOKUP_MANAGE);

  const [records, setRecords] = useState<LookupAdminRecord[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [deleteTarget, setDeleteTarget] = useState<LookupAdminRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token || !canManage) return;
    const res = await lookupApi.listAdminPaginated(token, { page, pageSize });
    setRecords(res.items);
    setTotalRecords(res.total);
  }, [token, canManage, page, pageSize]);

  useEffect(() => {
    if (!canManage) return;
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [canManage, load]);

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError("");
    try {
      await lookupApi.deleteRecord(token, deleteTarget.id);
      setDeleteTarget(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete lookup record");
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.lookupAdminTitle}</h1>
          <p className="text-xs text-stone-500">{t.lookupAdminSubtitle}</p>
        </div>
        {canManage && (
          <Link
            to={CRUD_ROUTES.ADMIN_LOOKUP_NEW}
            data-testid="new-lookup-link"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-3.5 w-3.5" /> {t.newLookupRecordBtn}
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
              <th className="whitespace-nowrap px-4 py-3 font-medium">Code</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Subject</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Category</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Status</th>
              <th className="whitespace-nowrap px-4 py-3 text-right font-medium">Query Fee</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Version</th>
              <th className="whitespace-nowrap px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {records.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                  No lookup records published yet.
                </td>
              </tr>
            ) : (
              records.map((rec) => {
                const isBusy = busyId === rec.id;

                return (
                  <tr key={rec.id} data-testid={`lookup-row-${rec.id}`}>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-teal-800">
                      {rec.record_code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-900">{rec.subject_name}</p>
                      <p className="line-clamp-1 text-[11px] text-stone-500">{rec.summary}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] text-stone-600">
                        {rec.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        data-testid={`lookup-status-${rec.id}`}
                        className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700"
                      >
                        {rec.status_badge}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-stone-900">
                      {formatMoney(rec.query_fee_cents)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        data-testid={`lookup-version-${rec.id}`}
                        className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] text-teal-800"
                      >
                        v{rec.version_lock}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={adminLookupDetailPath(rec.id)}
                          data-testid={`view-lookup-${rec.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          <Eye className="h-3 w-3" /> {t.viewDetail}
                        </Link>
                        {canManage && (
                          <>
                            <Link
                              to={adminLookupEditPath(rec.id)}
                              data-testid={`edit-lookup-${rec.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                            >
                              <Pencil className="h-3 w-3" /> {t.editRecord}
                            </Link>
                            <button
                              type="button"
                              data-testid={`delete-lookup-${rec.id}`}
                              aria-label={`Delete lookup record ${rec.record_code}`}
                              disabled={isBusy}
                              onClick={() => setDeleteTarget(rec)}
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
        total={totalRecords}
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
            ? `${deleteTarget.record_code} — ${deleteTarget.subject_name}. ${t.dangerDeleteDesc}`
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
