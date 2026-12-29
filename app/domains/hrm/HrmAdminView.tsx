import React, { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Lock, Plus, Users } from "lucide-react";
import { hrmApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Employee } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function HrmAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const isUnlocked = dashboard.company.enabled_modules.includes(MODULE_KEYS.HRM);
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.HRM_WRITE);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [branchId, setBranchId] = useState(dashboard.branches[0]?.id || "");
  const [employeeCode, setEmployeeCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("Operations");
  const [jobTitle, setJobTitle] = useState("Specialist");
  const [salaryDollars, setSalaryDollars] = useState("2200");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token || !isUnlocked) return;
    setEmployees(await hrmApi.listEmployees(token));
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
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {employees.map((emp) => (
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
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
