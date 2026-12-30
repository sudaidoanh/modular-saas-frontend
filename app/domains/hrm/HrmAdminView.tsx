import React, { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Lock, ShieldAlert } from "lucide-react";
import { hrmApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Employee, PayrollRun } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { HrmEmployeesPanel, type EmployeeDraft } from "./HrmEmployeesPanel";
import { HrmPayrollPanel } from "./HrmPayrollPanel";

export function HrmAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const isUnlocked = dashboard.company.enabled_modules.includes(MODULE_KEYS.HRM);
  const canRead = dashboard.actor.permissions.includes(PERMISSIONS.HRM_READ);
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
    if (!token || !isUnlocked || !canRead) return;
    const [emps, runs] = await Promise.all([
      hrmApi.listEmployees(token),
      hrmApi.listPayrollRuns(token),
    ]);
    setEmployees(emps);
    setPayrollRuns(runs);
  }, [token, isUnlocked, canRead]);

  useEffect(() => {
    if (!isUnlocked || !canRead) return;
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [isUnlocked, canRead, load]);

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

  if (!canRead) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.hrmTitle}</h1>
          <p className="text-xs text-stone-500">{t.hrmSubtitle}</p>
        </div>
        <div
          data-testid="hrm-permission-denied"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-950"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            {t.permissionRequiredPrefix}{" "}
            <span className="font-mono font-semibold">{PERMISSIONS.HRM_READ}</span>{" "}
            {t.hrmPermissionRequiredSuffix}
          </p>
        </div>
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

      <HrmEmployeesPanel
        employees={employees}
        branches={dashboard.branches}
        canWrite={canWrite}
        branchId={branchId}
        employeeCode={employeeCode}
        fullName={fullName}
        email={email}
        department={department}
        jobTitle={jobTitle}
        salaryDollars={salaryDollars}
        editingId={editingId}
        editDraft={editDraft}
        busyId={busyId}
        onBranchIdChange={setBranchId}
        onEmployeeCodeChange={setEmployeeCode}
        onFullNameChange={setFullName}
        onEmailChange={setEmail}
        onDepartmentChange={setDepartment}
        onJobTitleChange={setJobTitle}
        onSalaryDollarsChange={setSalaryDollars}
        onEditDraftChange={setEditDraft}
        onCreate={onCreate}
        onStartEdit={startEdit}
        onSaveEdit={onSaveEdit}
        onCancelEdit={() => setEditingId(null)}
        onDelete={onDelete}
      />

      <HrmPayrollPanel
        branches={dashboard.branches}
        payrollRuns={payrollRuns}
        canWrite={canWrite}
        payMonth={payMonth}
        payrollBranchId={payrollBranchId}
        payrollBusy={payrollBusy}
        payrollNotice={payrollNotice}
        onPayMonthChange={setPayMonth}
        onPayrollBranchIdChange={setPayrollBranchId}
        onRunPayroll={onRunPayroll}
      />
    </div>
  );
}
