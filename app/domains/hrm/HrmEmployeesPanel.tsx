import React from "react";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch, Employee } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

export interface EmployeeDraft {
  department: string;
  job_title: string;
  monthly_salary_cents: string;
  branch_id: string;
}

interface HrmEmployeesPanelProps {
  employees: Employee[];
  branches: Branch[];
  canWrite: boolean;
  branchId: string;
  employeeCode: string;
  fullName: string;
  email: string;
  department: string;
  jobTitle: string;
  salaryDollars: string;
  editingId: string | null;
  editDraft: EmployeeDraft;
  busyId: string | null;
  onBranchIdChange: (value: string) => void;
  onEmployeeCodeChange: (value: string) => void;
  onFullNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onJobTitleChange: (value: string) => void;
  onSalaryDollarsChange: (value: string) => void;
  onEditDraftChange: (updater: (prev: EmployeeDraft) => EmployeeDraft) => void;
  onCreate: (e: React.FormEvent) => void;
  onStartEdit: (emp: Employee) => void;
  onSaveEdit: (e: React.FormEvent, empId: string) => void;
  onCancelEdit: () => void;
  onDelete: (empId: string) => void;
}

export function HrmEmployeesPanel({
  employees,
  branches,
  canWrite,
  branchId,
  employeeCode,
  fullName,
  email,
  department,
  jobTitle,
  salaryDollars,
  editingId,
  editDraft,
  busyId,
  onBranchIdChange,
  onEmployeeCodeChange,
  onFullNameChange,
  onEmailChange,
  onDepartmentChange,
  onJobTitleChange,
  onSalaryDollarsChange,
  onEditDraftChange,
  onCreate,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDelete,
}: HrmEmployeesPanelProps) {
  const { t } = useLocale();

  return (
    <>
      {canWrite && (
        <form
          onSubmit={onCreate}
          className="grid gap-2.5 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-3"
        >
          <input
            value={employeeCode}
            onChange={(e) => onEmployeeCodeChange(e.target.value)}
            placeholder="EMP-099"
            required
            className="rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
          />
          <input
            value={fullName}
            onChange={(e) => onFullNameChange(e.target.value)}
            placeholder="Full Name"
            required
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="staff@company.dev"
            required
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
          <select
            value={branchId}
            onChange={(e) => onBranchIdChange(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
          <input
            value={department}
            onChange={(e) => onDepartmentChange(e.target.value)}
            placeholder="Department"
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
          <div className="flex gap-2">
            <input
              value={jobTitle}
              onChange={(e) => onJobTitleChange(e.target.value)}
              placeholder="Title"
              className="w-1/2 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              value={salaryDollars}
              onChange={(e) => onSalaryDollarsChange(e.target.value)}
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
                              onEditDraftChange((prev) => ({ ...prev, branch_id: e.target.value }))
                            }
                            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                          >
                            {branches.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name} ({b.code})
                              </option>
                            ))}
                          </select>
                          <input
                            aria-label={`Edit department for ${emp.employee_code}`}
                            value={editDraft.department}
                            onChange={(e) =>
                              onEditDraftChange((prev) => ({ ...prev, department: e.target.value }))
                            }
                            required
                            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            aria-label={`Edit job_title for ${emp.employee_code}`}
                            value={editDraft.job_title}
                            onChange={(e) =>
                              onEditDraftChange((prev) => ({ ...prev, job_title: e.target.value }))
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
                              onEditDraftChange((prev) => ({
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
                            onClick={onCancelEdit}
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
                          onClick={() => onStartEdit(emp)}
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
    </>
  );
}
