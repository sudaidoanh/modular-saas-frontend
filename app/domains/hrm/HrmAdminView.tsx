import React, { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Lock, Pencil, Play, Plus, Trash2, Users } from "lucide-react";
import { hrmApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Employee, PayrollRun } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface EmployeeDraft {
  department: string;
  job_title: string;
  monthly_salary_cents: string;
  branch_id: string;
}

export function HrmAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const isUnlocked = dashboard.company.enabled_modules.includes(MODULE_KEYS.HRM);
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.HRM_WRITE);

  const defaultBranchId = dashboard.actor.branch_scope_id || dashboard.branches[0]?.id || "";
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>([]);
  const [branchId, setBranchId] = useState(defaultBranchId);
  const [payMonth, setPayMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [payrollBranchId, setPayrollBranchId] = useState(defaultBranchId);
  const [payrollBusy, setPayrollBusy] = useState(false);
  const [payrollNotice, setPayrollNotice] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("Operations");
  const [jobTitle, setJobTitle] = useState("Specialist");
  const [salaryDollars, setSalaryDollars] = useState("2200");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EmployeeDraft>({
    department: "",
    job_title: "",
    monthly_salary_cents: "0",
    branch_id: "",
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token || !isUnlocked) return;
    const [emps, runs] = await Promise.all([
      hrmApi.listEmployees(token),
      hrmApi.listPayrollRuns(token),
    ]);
    setEmployees(emps);
    setPayrollRuns(runs);
  }, [token, isUnlocked]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  if (!isUnlocked) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
        <Lock className="mx-auto h-8 w-8 text-amber-700" />
        <h1 className="mt-3 text-lg font-bold text-amber-950">{t.hrmTitle}</h1>
        <p className="mx-auto mt-2 max-w-xl text-xs text-amber-900">{t.hrmUpgradeRequired}</p>
        <Link
          to={APP_ROUTES.ADMIN_BILLING}
          className="mt-4 inline-block rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
        >
          {t.billingUpgradeBtn}
        </Link>
      </div>
    );
  }

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    try {
      await hrmApi.createEmployee(token, {
        branch_id: branchId || dashboard.branches[0]?.id,
        employee_code: employeeCode.toUpperCase(),
        full_name: fullName,
        email,
        department,
        job_title: jobTitle,
        monthly_salary_cents: Math.round(Number(salaryDollars) * 100),
      });
      setEmployeeCode("");
      setFullName("");
      setEmail("");
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Create employee failed");
    }
  }

  function startEdit(emp: Employee) {
    setError("");
    setEditingId(emp.id);
    setEditDraft({
      department: emp.department,
      job_title: emp.job_title,
      monthly_salary_cents: String(emp.monthly_salary_cents),
      branch_id: emp.branch_id,
    });
  }

  async function onSaveEdit(e: React.FormEvent, empId: string) {
    e.preventDefault();
    if (!token) return;
    setBusyId(empId);
    setError("");
    try {
      await hrmApi.updateEmployee(token, empId, {
        department: editDraft.department,
        job_title: editDraft.job_title,
        monthly_salary_cents: Math.round(Number(editDraft.monthly_salary_cents)),
        branch_id: editDraft.branch_id,
      });
      setEditingId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update employee");
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete(empId: string) {
    if (!token) return;
    setBusyId(empId);
    setError("");
    try {
      await hrmApi.deleteEmployee(token, empId);
      if (editingId === empId) setEditingId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete employee");
    } finally {
      setBusyId(null);
    }
  }

  async function onRunPayroll(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setPayrollBusy(true);
    setError("");
    setPayrollNotice("");
    try {
      const run = await hrmApi.runPayroll(token, {
        pay_month: payMonth,
        branch_id: payrollBranchId || defaultBranchId || null,
      });
      const entrySuffix = run.entry_number ? ` · ${run.entry_number}` : "";
      setPayrollNotice(
        `${t.payrollTitle}: ${run.pay_month} (${run.branch_name}) — ${formatMoney(run.total_salary_cents)}${entrySuffix}`
      );
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to run payroll");
    } finally {
      setPayrollBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{t.hrmTitle}</h1>
        <p className="text-xs text-stone-500">{t.hrmSubtitle}</p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={onCreate}
          className="grid gap-2.5 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-3"
        >
          <input
            value={employeeCode}
            onChange={(e) => setEmployeeCode(e.target.value)}
            placeholder="EMP-099"
            required
            className="rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
          />
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            required
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@company.dev"
            required
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {dashboard.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
          <input
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Department"
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
          <div className="flex gap-2">
            <input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Title"
              className="w-1/2 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              value={salaryDollars}
              onChange={(e) => setSalaryDollars(e.target.value)}
              className="w-1/2 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white sm:col-span-3"
          >
            <Plus className="h-3.5 w-3.5" /> {t.hrmAddEmployee}
          </button>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Branch</th>
              <th className="px-4 py-3">Department / Title</th>
              <th className="px-4 py-3 text-right">Monthly Salary</th>
              {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {employees.map((emp) => {
              const isEditing = canWrite && editingId === emp.id;
              const isBusy = busyId === emp.id;

              if (isEditing) {
                return (
                  <tr key={emp.id}>
                    <td colSpan={6} className="bg-stone-50 px-4 py-3">
                      <form onSubmit={(e) => onSaveEdit(e, emp.id)} className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-teal-800">
                            {emp.employee_code}
                          </span>
                          <span className="font-medium text-stone-900">{emp.full_name}</span>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-4">
                          <select
                            aria-label={`Edit branch for ${emp.employee_code}`}
                            value={editDraft.branch_id}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, branch_id: e.target.value }))
                            }
                            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                          >
                            {dashboard.branches.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name} ({b.code})
                              </option>
                            ))}
                          </select>
                          <input
                            aria-label={`Edit department for ${emp.employee_code}`}
                            value={editDraft.department}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, department: e.target.value }))
                            }
                            required
                            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            aria-label={`Edit job_title for ${emp.employee_code}`}
                            value={editDraft.job_title}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, job_title: e.target.value }))
                            }
                            required
                            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="number"
                            min={0}
                            aria-label={`Edit monthly_salary_cents for ${emp.employee_code}`}
                            value={editDraft.monthly_salary_cents}
                            onChange={(e) =>
                              setEditDraft((prev) => ({
                                ...prev,
                                monthly_salary_cents: e.target.value,
                              }))
                            }
                            required
                            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            data-testid={`save-employee-${emp.id}`}
                            disabled={isBusy}
                            className="rounded-lg bg-stone-900 px-3 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                          >
                            {t.actionSave}
                          </button>
                          <button
                            type="button"
                            data-testid={`cancel-employee-${emp.id}`}
                            disabled={isBusy}
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                          >
                            {t.actionCancel}
                          </button>
                        </div>
                      </form>
                    </td>
                  </tr>
                );
              }

              return (
                <tr key={emp.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-teal-800">
                    {emp.employee_code}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 font-medium text-stone-900">
                      <Users className="h-3.5 w-3.5 text-stone-400" />
                      {emp.full_name}
                    </div>
                    <div className="text-stone-500">{emp.email}</div>
                  </td>
                  <td className="px-4 py-3">{emp.branch_name}</td>
                  <td className="px-4 py-3">
                    {emp.department} · {emp.job_title}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">
                    {formatMoney(emp.monthly_salary_cents)}
                  </td>
                  {canWrite && (
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          data-testid={`edit-employee-${emp.id}`}
                          disabled={isBusy}
                          onClick={() => startEdit(emp)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                        >
                          <Pencil className="h-3 w-3" /> {t.actionEdit}
                        </button>
                        <button
                          type="button"
                          data-testid={`delete-employee-${emp.id}`}
                          aria-label={`Delete employee ${emp.full_name}`}
                          disabled={isBusy}
                          onClick={() => onDelete(emp.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" /> {t.actionDelete}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-stone-900">{t.payrollTitle}</h2>
          <p className="text-xs text-stone-500">{t.payrollSubtitle}</p>
        </div>

        {payrollNotice && (
          <div
            data-testid="payroll-notice"
            className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
          >
            {payrollNotice}
          </div>
        )}

        {canWrite && (
          <form
            onSubmit={onRunPayroll}
            className="grid items-end gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-3"
          >
            <div>
              <label
                htmlFor="payroll-month"
                className="mb-1 block text-[11px] font-medium text-stone-600"
              >
                {t.payrollMonthLabel}
              </label>
              <input
                id="payroll-month"
                type="month"
                value={payMonth}
                onChange={(e) => setPayMonth(e.target.value)}
                required
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="payroll-branch"
                className="mb-1 block text-[11px] font-medium text-stone-600"
              >
                {t.branchLabel}
              </label>
              <select
                id="payroll-branch"
                aria-label="Payroll Branch"
                value={payrollBranchId}
                onChange={(e) => setPayrollBranchId(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {dashboard.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={payrollBusy}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" /> {t.payrollRunBtn}
            </button>
          </form>
        )}

        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <div className="border-b border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-700">
            {t.payrollHistoryTitle}
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50/70 text-stone-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Month</th>
                <th className="px-4 py-2.5 font-medium">Branch</th>
                <th className="px-4 py-2.5 text-right font-medium">Employees</th>
                <th className="px-4 py-2.5 text-right font-medium">Total Salary</th>
                <th className="px-4 py-2.5 font-medium">Journal Entry</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {payrollRuns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-stone-500">
                    —
                  </td>
                </tr>
              ) : (
                payrollRuns.map((run) => (
                  <tr key={run.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-stone-900">
                      {run.pay_month}
                    </td>
                    <td className="px-4 py-3 text-stone-700">{run.branch_name}</td>
                    <td className="px-4 py-3 text-right font-mono">{run.employee_count}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-stone-900">
                      {formatMoney(run.total_salary_cents)}
                    </td>
                    <td className="px-4 py-3 font-mono text-teal-800">
                      {run.entry_number || run.journal_entry_id}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                          run.status === "posted"
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-stone-100 text-stone-700"
                        }`}
                      >
                        {run.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
