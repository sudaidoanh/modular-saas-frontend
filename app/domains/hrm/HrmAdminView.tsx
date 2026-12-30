import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  Stack,
  Tabs,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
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

type HrmTab = "overview" | "employees" | "payroll";

export function HrmAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const isUnlocked = dashboard.company.enabled_modules.includes(MODULE_KEYS.HRM);
  const canRead = dashboard.actor.permissions.includes(PERMISSIONS.HRM_READ);
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.HRM_WRITE);

  const defaultBranchId = dashboard.actor.branch_scope_id || dashboard.branches[0]?.id || "";
  const [activeTab, setActiveTab] = useState<HrmTab>("overview");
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
      <Paper withBorder p="xl" radius="lg">
        <Stack align="center" gap="sm" ta="center">
          <ThemeIcon size={48} radius="xl" variant="light" color="yellow">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </ThemeIcon>
          <Title order={1} size="h3">
            {t.hrmTitle}
          </Title>
          <Text size="xs" c="dimmed" maw={520}>
            {t.hrmUpgradeRequired}
          </Text>
          <Button component={Link} to={APP_ROUTES.ADMIN_BILLING} size="xs" mt="xs">
            {t.billingUpgradeBtn}
          </Button>
        </Stack>
      </Paper>
    );
  }

  if (!canRead) {
    return (
      <Stack gap="md">
        <Stack gap={2}>
          <Title order={1} size="h2">
            {t.hrmTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.hrmSubtitle}
          </Text>
        </Stack>
        <Alert
          data-testid="hrm-permission-denied"
          color="yellow"
          variant="light"
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
        >
          <Text size="xs">
            {t.permissionRequiredPrefix}{" "}
            <Text span ff="monospace" fw={600}>
              {PERMISSIONS.HRM_READ}
            </Text>{" "}
            {t.hrmPermissionRequiredSuffix}
          </Text>
        </Alert>
      </Stack>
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

  const employeesPanel = (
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
  );

  const payrollPanel = (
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
  );

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
        <Stack gap={2}>
          <Title order={1} size="h2">
            {t.hrmTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.hrmSubtitle}
          </Text>
        </Stack>
        {canWrite && (
          <Button
            component={Link}
            to={CRUD_ROUTES.ADMIN_HRM_NEW}
            data-testid="new-employee-link"
            size="xs"
            leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.newEmployeeBtn}
          </Button>
        )}
      </Group>

      {error && (
        <Alert color="red" variant="light">
          <Text size="xs">{error}</Text>
        </Alert>
      )}

      <Tabs
        value={activeTab}
        onChange={(val) => {
          if (val) setActiveTab(val as HrmTab);
        }}
        keepMounted={false}
      >
        <Tabs.List aria-label={t.hrmTitle}>
          <Tabs.Tab value="overview">{t.sidebarHrm}</Tabs.Tab>
          <Tabs.Tab
            value="employees"
            rightSection={
              <Badge size="xs" variant="light">
                {empTotal}
              </Badge>
            }
          >
            {t.colEmployee}
          </Tabs.Tab>
          <Tabs.Tab
            value="payroll"
            rightSection={
              <Badge size="xs" variant="light">
                {runTotal}
              </Badge>
            }
          >
            {t.payrollTitle}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="overview" pt="md">
          <Stack gap="xl">
            {employeesPanel}
            {payrollPanel}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="employees" pt="md">
          {employeesPanel}
        </Tabs.Panel>

        <Tabs.Panel value="payroll" pt="md">
          {payrollPanel}
        </Tabs.Panel>
      </Tabs>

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
    </Stack>
  );
}
