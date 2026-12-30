import React from "react";
import { Play } from "lucide-react";
import { PAGINATION_LIMITS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch, PayrollRun } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";

interface HrmPayrollPanelProps {
  branches: Branch[];
  payrollRuns: PayrollRun[];
  total: number;
  page: number;
  pageSize: number;
  canWrite: boolean;
  payMonth: string;
  payrollBranchId: string;
  payrollBusy: boolean;
  payrollNotice: string;
  onPayMonthChange: (value: string) => void;
  onPayrollBranchIdChange: (value: string) => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  onRunPayroll: (e: React.FormEvent) => void;
}

export function HrmPayrollPanel({
  branches,
  payrollRuns,
  total,
  page,
  pageSize,
  canWrite,
  payMonth,
  payrollBranchId,
  payrollBusy,
  payrollNotice,
  onPayMonthChange,
  onPayrollBranchIdChange,
  onPageChange,
  onPageSizeChange,
  onRunPayroll,
}: HrmPayrollPanelProps) {
  const { t } = useLocale();

  return (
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
              onChange={(e) => onPayMonthChange(e.target.value)}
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
              onChange={(e) => onPayrollBranchIdChange(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {branches.map((b) => (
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

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={total}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </section>
  );
}
