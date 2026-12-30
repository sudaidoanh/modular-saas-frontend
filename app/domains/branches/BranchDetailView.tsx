import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { Archive, ArrowLeft, Building2, MapPin, Pencil } from "lucide-react";
import { branchesApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, PERMISSIONS, adminBranchEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { TranslationsPreviewCard } from "~/core/ui/TranslationsPreviewCard";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BranchDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.BRANCHES_MANAGE);

  const [branch, setBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const loadBranch = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setBranch(await branchesApi.getById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load branch");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadBranch();
  }, [loadBranch]);

  async function confirmArchive() {
    if (!token || !branch) return;
    setArchiving(true);
    setError("");
    try {
      await branchesApi.archive(token, branch.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_BRANCHES);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to archive branch");
      setConfirmOpen(false);
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={APP_ROUTES.ADMIN_BRANCHES}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
        </Link>

        {branch && canManage && (
          <div className="flex items-center gap-2">
            <Link
              to={adminBranchEditPath(branch.id)}
              data-testid="detail-edit-branch"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Pencil className="h-3.5 w-3.5" /> {t.editRecord}
            </Link>
            {!branch.is_headquarters && branch.is_active && (
              <button
                type="button"
                data-testid="detail-archive-branch"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <Archive className="h-3.5 w-3.5" /> {t.actionArchive}
              </button>
            )}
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
      ) : !branch ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.recordNotFound}
        </div>
      ) : (
        <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-xs font-bold text-teal-800">
              {branch.code}
            </span>
            <span
              data-testid="branch-detail-version"
              className="rounded bg-teal-50 px-2 py-0.5 font-mono text-xs text-teal-800"
            >
              {t.versionLockLabel}: v{branch.version_lock}
            </span>
            <span
              className={`rounded px-2 py-0.5 font-mono text-xs ${
                branch.is_active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"
              }`}
            >
              {branch.is_active ? t.statusActive : t.statusArchived}
            </span>
            {branch.is_headquarters && (
              <span className="rounded bg-stone-900 px-2 py-0.5 font-mono text-xs text-white">
                HQ
              </span>
            )}
          </div>

          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <Building2 className="h-6 w-6 text-stone-400" />
            {branch.translations?.[locale]?.name?.trim() || branch.name}
          </h1>

          {(branch.translations?.[locale]?.description?.trim() || branch.description) && (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-700">
              {branch.translations?.[locale]?.description?.trim() || branch.description}
            </p>
          )}

          <dl className="grid gap-4 rounded-xl border border-stone-100 bg-stone-50 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                {t.cityLabel}
              </dt>
              <dd className="mt-1 flex items-center gap-1 text-sm font-medium text-stone-900">
                <MapPin className="h-3.5 w-3.5 text-stone-400" />
                {branch.city}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Address
              </dt>
              <dd className="mt-1 text-sm font-medium text-stone-900">
                {branch.translations?.[locale]?.address?.trim() || branch.address}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Manager
              </dt>
              <dd className="mt-1 text-sm font-medium text-stone-900">
                {branch.manager_name || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Created At
              </dt>
              <dd className="mt-1 font-mono text-xs text-stone-700">{branch.created_at}</dd>
            </div>
          </dl>

          <TranslationsPreviewCard
            translations={branch.translations}
            fields={[
              { key: "name", label: "Branch Name" },
              { key: "description", label: t.branchDescriptionLabel },
              { key: "address", label: "Street Address" },
            ]}
          />
        </div>
      )}

      <ConfirmDangerModal
        open={confirmOpen}
        variant="warning"
        title={t.dangerArchiveTitle}
        description={branch ? `${branch.name} (${branch.code}) — ${t.dangerArchiveDesc}` : ""}
        confirmLabel={t.actionArchive}
        loading={archiving}
        onConfirm={confirmArchive}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
