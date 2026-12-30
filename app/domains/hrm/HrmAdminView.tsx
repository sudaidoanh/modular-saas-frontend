import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Lock, Plus, ShieldAlert } from "lucide-react";
import { generateIdempotencyKey, hrmApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, CRUD_ROUTES, MODULE_KEYS, PAGINATION, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Employee, PayrollRun } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { HrmEmployeesPanel } from "./HrmEmployeesPanel";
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
  const [empTotal, setEmpTotal] = useState(0);
  const [empPage, setEmpPage] = useState(1);
  const [empPageSize, setEmpPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>([]);
  const [runTotal, setRunTotal] = useState(0);
  const [runPage, setRunPage] = useState(1);
  const [runPageSize, setRunPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [payMonth, setPayMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [payrollBranchId, setPayrollBranchId] = useState(defaultBranchId);
  const [payrollBusy, setPayrollBusy] = useState(false);
  const [payrollNotice, setPayrollNotice] = useState("");
  const [payrollConfirmOpen, setPayrollConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const pendingPayrollKeysRef = useRef<Map<string, string>>(new Map());

  const loadEmployees = useCallback(async () => {
    if (!token || !isUnlocked || !canRead) return;
    const res = await hrmApi.listEmployeesPaginated(token, {
      page: empPage,
      pageSize: empPageSize,
    });
    setEmployees(res.items);
    setEmpTotal(res.total);
  }, [token, isUnlocked, canRead, empPage, empPageSize]);

  const loadPayrollRuns = useCallback(async () => {
    if (!token || !isUnlocked || !canRead) return;
    const res = await hrmApi.listPayrollPaginated(token, {
      page: runPage,
      pageSize: runPageSize,
    });
    setPayrollRuns(res.items);
    setRunTotal(res.total);
  }, [token, isUnlocked, canRead, runPage, runPageSize]);

  const load = useCallback(async () => {
    await Promise.all([loadEmployees(), loadPayrollRuns()]);
  }, [loadEmployees, loadPayrollRuns]);

  useEffect(() => {
    if (!isUnlocked || !canRead) return;
    loadEmployees().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [isUnlocked, canRead, loadEmployees]);

  useEffect(() => {
    if (!isUnlocked || !canRead) return;
    loadPayrollRuns().catch((e: unknown) =>
      setError(e instanceof Error ? e.message : "Load failed")
    );
  }, [isUnlocked, canRead, loadPayrollRuns]);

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

  const effectivePayrollBranchId = payrollBranchId || defaultBranchId || "";
  const payrollBranchName =
    dashboard.branches.find((b) => b.id === effectivePayrollBranchId)?.name || t.allBranches;

  async function confirmDeleteEmployee() {
    if (!token || !deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError("");
    try {
      await hrmApi.deleteEmployee(token, deleteTarget.id);
      setDeleteTarget(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete employee");
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  }

  function requestRunPayroll(e: React.FormEvent) {
    e.preventDefault();
    if (!payMonth) return;
    setError("");
    setPayrollNotice("");
    const scopeKey = `${payMonth}:${effectivePayrollBranchId || "all"}`;
    if (!pendingPayrollKeysRef.current.has(scopeKey)) {
      pendingPayrollKeysRef.current.set(
        scopeKey,
        generateIdempotencyKey(`payroll-run-${payMonth}`)
      );
    }
    setPayrollConfirmOpen(true);
  }

  async function confirmRunPayroll() {
    if (!token) return;
    const scopeKey = `${payMonth}:${effectivePayrollBranchId || "all"}`;
    let idempotencyKey = pendingPayrollKeysRef.current.get(scopeKey);
    if (!idempotencyKey) {
      idempotencyKey = generateIdempotencyKey(`payroll-run-${payMonth}`);
      pendingPayrollKeysRef.current.set(scopeKey, idempotencyKey);
    }

    setPayrollBusy(true);
    setError("");
    setPayrollNotice("");
    try {
      const run = await hrmApi.runPayroll(
        token,
        {
          pay_month: payMonth,
          branch_id: effectivePayrollBranchId || null,
        },
        idempotencyKey
      );
      pendingPayrollKeysRef.current.delete(scopeKey);
      const entrySuffix = run.entry_number ? ` · ${run.entry_number}` : "";
      setPayrollNotice(
        `${t.payrollTitle}: ${run.pay_month} (${run.branch_name}) — ${formatMoney(run.total_salary_cents)}${entrySuffix}`
      );
      setPayrollConfirmOpen(false);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to run payroll");
      setPayrollConfirmOpen(false);
    } finally {
      setPayrollBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.hrmTitle}</h1>
          <p className="text-xs text-stone-500">{t.hrmSubtitle}</p>
        </div>
        {canWrite && (
          <Link
            to={CRUD_ROUTES.ADMIN_HRM_NEW}
            data-testid="new-employee-link"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-3.5 w-3.5" /> {t.newEmployeeBtn}
          </Link>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <HrmEmployeesPanel
        employees={employees}
        total={empTotal}
        page={empPage}
        pageSize={empPageSize}
        canWrite={canWrite}
        busyId={busyId}
        onPageChange={setEmpPage}
        onPageSizeChange={(nextSize) => {
          setEmpPageSize(nextSize);
          setEmpPage(1);
        }}
        onRequestDelete={(emp) => setDeleteTarget(emp)}
      />

      <HrmPayrollPanel
        branches={dashboard.branches}
        payrollRuns={payrollRuns}
        total={runTotal}
        page={runPage}
        pageSize={runPageSize}
        canWrite={canWrite}
        payMonth={payMonth}
        payrollBranchId={payrollBranchId}
        payrollBusy={payrollBusy}
        payrollNotice={payrollNotice}
        onPayMonthChange={setPayMonth}
        onPayrollBranchIdChange={setPayrollBranchId}
        onPageChange={setRunPage}
        onPageSizeChange={(nextSize) => {
          setRunPageSize(nextSize);
          setRunPage(1);
        }}
        onRunPayroll={requestRunPayroll}
      />

      <ConfirmDangerModal
        open={deleteTarget !== null}
        variant="danger"
        title={t.dangerDeleteTitle}
        description={
          deleteTarget
            ? `${deleteTarget.full_name} (${deleteTarget.employee_code}) — ${t.dangerDeleteDesc}`
            : ""
        }
        confirmLabel={t.actionDelete}
        loading={busyId !== null}
        onConfirm={confirmDeleteEmployee}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDangerModal
        open={payrollConfirmOpen}
        variant="warning"
        title={t.dangerPayrollTitle}
        description={`${payMonth} · ${payrollBranchName} — ${t.dangerPayrollDesc}`}
        confirmLabel={t.payrollRunBtn}
        loading={payrollBusy}
        onConfirm={confirmRunPayroll}
        onCancel={() => setPayrollConfirmOpen(false)}
      />
    </div>
  );
}
