import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft, Pencil, SearchCheck, Trash2 } from "lucide-react";
import { lookupApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, PERMISSIONS, adminLookupEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { LookupAdminRecord } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { TranslationsPreviewCard } from "~/core/ui/TranslationsPreviewCard";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function LookupRecordDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.LOOKUP_MANAGE);

  const [record, setRecord] = useState<LookupAdminRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadRecord = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setRecord(await lookupApi.getRecordById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load lookup record");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  async function confirmDelete() {
    if (!token || !record) return;
    setDeleting(true);
    setError("");
    try {
      await lookupApi.deleteRecord(token, record.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_LOOKUP);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete lookup record");
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={APP_ROUTES.ADMIN_LOOKUP}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
        </Link>

        {record && canManage && (
          <div className="flex items-center gap-2">
            <Link
              to={adminLookupEditPath(record.id)}
              data-testid="detail-edit-lookup"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Pencil className="h-3.5 w-3.5" /> {t.editRecord}
            </Link>
            <button
              type="button"
              data-testid="detail-delete-lookup"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" /> {t.actionDelete}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.loadingRecord}
        </div>
      ) : !record ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.recordNotFound}
        </div>
      ) : (
        <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-xs font-bold text-teal-800">
              {record.record_code}
            </span>
            <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-xs text-stone-700">
              {record.category}
            </span>
            <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-xs font-medium text-emerald-700">
              {record.status_badge}
            </span>
            <span
              data-testid="lookup-detail-version"
              className="rounded bg-teal-50 px-2 py-0.5 font-mono text-xs text-teal-800"
            >
              {t.versionLockLabel}: v{record.version_lock}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
              <SearchCheck className="h-6 w-6 text-teal-700" />
              {record.translations?.[locale]?.subject_name?.trim() || record.subject_name}
            </h1>
            <span className="rounded-lg bg-stone-100 px-3 py-1 font-mono text-sm font-bold text-stone-900">
              {formatMoney(record.query_fee_cents)}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-stone-700">
            {record.translations?.[locale]?.summary?.trim() || record.summary}
          </p>

          {(record.translations?.[locale]?.description?.trim() || record.description) && (
            <div className="rounded-xl border border-stone-100 bg-stone-50 p-4">
              <h2 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                {t.lookupDescriptionLabel}
              </h2>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-700">
                {record.translations?.[locale]?.description?.trim() || record.description}
              </p>
            </div>
          )}

          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
              Details JSON
            </h2>
            <pre
              data-testid="lookup-detail-json"
              className="overflow-x-auto rounded-xl border border-stone-100 bg-stone-50 p-4 font-mono text-xs text-stone-800"
            >
              {JSON.stringify(record.details, null, 2)}
            </pre>
          </div>

          <TranslationsPreviewCard
            translations={record.translations}
            fields={[
              { key: "subject_name", label: "Subject Name" },
              { key: "summary", label: "Summary" },
              { key: "description", label: t.lookupDescriptionLabel },
            ]}
          />

          <p className="font-mono text-[11px] text-stone-500">Created At: {record.created_at}</p>
        </div>
      )}

      <ConfirmDangerModal
        open={confirmOpen}
        variant="danger"
        title={t.dangerDeleteTitle}
        description={
          record ? `${record.record_code} — ${record.subject_name}. ${t.dangerDeleteDesc}` : ""
        }
        confirmLabel={t.actionDelete}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
