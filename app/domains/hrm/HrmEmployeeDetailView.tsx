import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft, Pencil, Trash2, Users } from "lucide-react";
import { hrmApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, PERMISSIONS, adminHrmEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Employee } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function HrmEmployeeDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.HRM_WRITE);

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadEmployee = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setEmployee(await hrmApi.getEmployeeById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load employee");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadEmployee();
  }, [loadEmployee]);

  async function confirmDelete() {
    if (!token || !employee) return;
    setDeleting(true);
    setError("");
    try {
      await hrmApi.deleteEmployee(token, employee.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_HRM);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete employee");
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={APP_ROUTES.ADMIN_HRM}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
        </Link>

        {employee && canWrite && (
          <div className="flex items-center gap-2">
            <Link
              to={adminHrmEditPath(employee.id)}
              data-testid="detail-edit-employee"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Pencil className="h-3.5 w-3.5" /> {t.editRecord}
            </Link>
            <button
              type="button"
              data-testid="detail-delete-employee"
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
      ) : !employee ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.recordNotFound}
        </div>
      ) : (
        <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-xs font-bold text-teal-800">
              {employee.employee_code}
            </span>
            <span
              data-testid="employee-detail-version"
              className="rounded bg-teal-50 px-2 py-0.5 font-mono text-xs text-teal-800"
            >
              {t.versionLockLabel}: v{employee.version_lock}
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-xs text-emerald-800">
              {employee.status}
            </span>
          </div>

          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <Users className="h-6 w-6 text-stone-400" />
            {employee.full_name}
          </h1>

          <dl className="grid gap-4 rounded-xl border border-stone-100 bg-stone-50 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Email
              </dt>
              <dd className="mt-1 font-mono text-xs font-medium text-stone-900">
                {employee.email}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                {t.branchLabel}
              </dt>
              <dd className="mt-1 text-sm font-medium text-stone-900">{employee.branch_name}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Department
              </dt>
              <dd className="mt-1 text-sm font-medium text-stone-900">{employee.department}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Job Title
              </dt>
              <dd className="mt-1 text-sm font-medium text-stone-900">{employee.job_title}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Monthly Salary
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-stone-900">
                {formatMoney(employee.monthly_salary_cents)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Hired At
              </dt>
              <dd className="mt-1 font-mono text-xs text-stone-700">{employee.hired_at}</dd>
            </div>
          </dl>
        </div>
      )}

      <ConfirmDangerModal
        open={confirmOpen}
        variant="danger"
        title={t.dangerDeleteTitle}
        description={
          employee
            ? `${employee.full_name} (${employee.employee_code}) — ${t.dangerDeleteDesc}`
            : ""
        }
        confirmLabel={t.actionDelete}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
