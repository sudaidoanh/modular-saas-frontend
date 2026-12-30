import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { generateIdempotencyKey, hrmApi, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface HrmEmployeeFormViewProps {
  mode: "create" | "edit";
}

export function HrmEmployeeFormView({ mode }: HrmEmployeeFormViewProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();

  const defaultBranchId = dashboard.actor.branch_scope_id || dashboard.branches[0]?.id || "";
  const [employeeCode, setEmployeeCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [branchId, setBranchId] = useState(defaultBranchId);
  const [department, setDepartment] = useState("Operations");
  const [jobTitle, setJobTitle] = useState("Specialist");
  const [salaryDollars, setSalaryDollars] = useState("2200.00");
  const [status, setStatus] = useState("active");
  const [versionLock, setVersionLock] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("employee-create")
  );
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  const resetCreateKey = () => {
    if (mode === "create") {
      setIdempotencyKey(generateIdempotencyKey("employee-create"));
    }
  };

  const loadRecord = useCallback(async () => {
    if (!token || mode !== "edit" || !id) return;
    setLoading(true);
    setError("");
    setStaleConflict(false);
    try {
      const emp = await hrmApi.getEmployeeById(token, id);
      setEmployeeCode(emp.employee_code);
      setFullName(emp.full_name);
      setEmail(emp.email);
      setBranchId(emp.branch_id);
      setDepartment(emp.department);
      setJobTitle(emp.job_title);
      setSalaryDollars((emp.monthly_salary_cents / 100).toFixed(2));
      setStatus(emp.status);
      setVersionLock(emp.version_lock);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load employee");
    } finally {
      setLoading(false);
    }
  }, [token, mode, id]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError("");
    setStaleConflict(false);

    const salaryCents = Math.round(Number(salaryDollars) * 100);

    try {
      if (mode === "create") {
        await hrmApi.createEmployee(
          token,
          {
            branch_id: branchId || dashboard.branches[0]?.id,
            employee_code: employeeCode.trim().toUpperCase(),
            full_name: fullName.trim(),
            email: email.trim(),
            department: department.trim(),
            job_title: jobTitle.trim(),
            monthly_salary_cents: salaryCents,
          },
          idempotencyKey
        );
        setIdempotencyKey(generateIdempotencyKey("employee-create"));
      } else if (id) {
        await hrmApi.updateEmployee(token, id, {
          branch_id: branchId,
          full_name: fullName.trim(),
          email: email.trim(),
          department: department.trim(),
          job_title: jobTitle.trim(),
          monthly_salary_cents: salaryCents,
          status,
          version_lock: versionLock,
        });
      }
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_HRM);
    } catch (err: unknown) {
      if (mode === "edit" && isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to save employee");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={APP_ROUTES.ADMIN_HRM}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-stone-900">
            {mode === "create" ? t.createEmployeeTitle : t.editEmployeeTitle}
          </h1>
        </div>
        {mode === "edit" && (
          <div className="flex items-center gap-2">
            {employeeCode && (
              <span className="rounded-lg bg-stone-100 px-2.5 py-1 font-mono text-xs font-semibold text-stone-700">
                {employeeCode}
              </span>
            )}
            <span
              data-testid="employee-form-version"
              className="rounded-lg bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800"
            >
              {t.versionLockLabel}: v{versionLock}
            </span>
          </div>
        )}
      </div>

      {staleConflict && <StaleVersionBanner onReload={loadRecord} reloading={loading} />}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.loadingRecord}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {mode === "create" && (
              <div>
                <label
                  htmlFor="employee-code"
                  className="mb-1 block text-xs font-medium text-stone-700"
                >
                  Employee Code
                </label>
                <input
                  id="employee-code"
                  value={employeeCode}
                  onChange={(e) => {
                    setEmployeeCode(e.target.value);
                    resetCreateKey();
                  }}
                  placeholder="EMP-099"
                  required
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="employee-full-name"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Full Name
              </label>
              <input
                id="employee-full-name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  resetCreateKey();
                }}
                placeholder="An Nguyen"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="employee-email"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Email
              </label>
              <input
                id="employee-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  resetCreateKey();
                }}
                placeholder="staff@company.dev"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="employee-branch"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.branchLabel}
              </label>
              <select
                id="employee-branch"
                value={branchId}
                onChange={(e) => {
                  setBranchId(e.target.value);
                  resetCreateKey();
                }}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {dashboard.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="employee-department"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Department
              </label>
              <input
                id="employee-department"
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  resetCreateKey();
                }}
                placeholder="Operations"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="employee-job-title"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Job Title
              </label>
              <input
                id="employee-job-title"
                value={jobTitle}
                onChange={(e) => {
                  setJobTitle(e.target.value);
                  resetCreateKey();
                }}
                placeholder="Specialist"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="employee-salary"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Monthly Salary (USD)
              </label>
              <input
                id="employee-salary"
                type="number"
                step="0.01"
                min="0"
                value={salaryDollars}
                onChange={(e) => {
                  setSalaryDollars(e.target.value);
                  resetCreateKey();
                }}
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            {mode === "edit" && (
              <div>
                <label
                  htmlFor="employee-status"
                  className="mb-1 block text-xs font-medium text-stone-700"
                >
                  Status
                </label>
                <select
                  id="employee-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4">
            <Link
              to={APP_ROUTES.ADMIN_HRM}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.actionCancel}
            </Link>
            <button
              type="submit"
              disabled={saving}
              data-testid="submit-employee-form"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? t.saving : mode === "create" ? t.hrmAddEmployee : t.actionSave}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
