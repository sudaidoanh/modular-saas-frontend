import { Link } from "react-router";
import { Eye, Pencil, Trash2, Users } from "lucide-react";
import { PAGINATION_LIMITS, adminHrmDetailPath, adminHrmEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Employee } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";

interface HrmEmployeesPanelProps {
  employees: Employee[];
  total: number;
  page: number;
  pageSize: number;
  canWrite: boolean;
  busyId: string | null;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  onRequestDelete: (emp: Employee) => void;
}

export function HrmEmployeesPanel({
  employees,
  total,
  page,
  pageSize,
  canWrite,
  busyId,
  onPageChange,
  onPageSizeChange,
  onRequestDelete,
}: HrmEmployeesPanelProps) {
  const { t } = useLocale();

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Code</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Employee</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Branch</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Department / Title</th>
              <th className="whitespace-nowrap px-4 py-3 text-right font-medium">Monthly Salary</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Status</th>
              <th className="whitespace-nowrap px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {employees.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                  —
                </td>
              </tr>
            ) : (
              employees.map((emp) => {
                const isBusy = busyId === emp.id;

                return (
                  <tr key={emp.id} data-testid={`employee-row-${emp.id}`}>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-teal-800">
                      {emp.employee_code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-medium text-stone-900">
                        <Users className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                        {emp.full_name}
                      </div>
                      <div className="text-stone-500">{emp.email}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{emp.branch_name}</td>
                    <td className="px-4 py-3">
                      {emp.department} · {emp.job_title}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold">
                      {formatMoney(emp.monthly_salary_cents)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-emerald-800">
                        {emp.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={adminHrmDetailPath(emp.id)}
                          data-testid={`view-employee-${emp.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          <Eye className="h-3 w-3" /> {t.viewDetail}
                        </Link>
                        {canWrite && (
                          <>
                            <Link
                              to={adminHrmEditPath(emp.id)}
                              data-testid={`edit-employee-${emp.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                            >
                              <Pencil className="h-3 w-3" /> {t.editRecord}
                            </Link>
                            <button
                              type="button"
                              data-testid={`delete-employee-${emp.id}`}
                              aria-label={`Delete employee ${emp.full_name}`}
                              disabled={isBusy}
                              onClick={() => onRequestDelete(emp)}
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
        total={total}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
}
