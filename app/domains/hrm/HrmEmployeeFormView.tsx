import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  NativeSelect,
  NumberInput,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { generateIdempotencyKey, hrmApi, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import { translateEnum } from "~/core/ui/StatusBadge";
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

  const branchOptions = dashboard.branches.map((b) => ({
    value: b.id,
    label: `${b.name} (${b.code})`,
  }));

  const statusOptions = [
    { value: "active", label: translateEnum("active", t) },
    { value: "inactive", label: translateEnum("inactive", t) },
  ];

  return (
    <Box maw={672} mx="auto">
      <Stack gap="lg">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Stack gap={6}>
            <div>
              <Button
                component={Link}
                to={APP_ROUTES.ADMIN_HRM}
                variant="subtle"
                size="xs"
                px={0}
                leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.backToList}
              </Button>
            </div>
            <Title order={1} size="h2">
              {mode === "create" ? t.createEmployeeTitle : t.editEmployeeTitle}
            </Title>
          </Stack>
          {mode === "edit" && (
            <Group gap="xs">
              {employeeCode && (
                <Badge variant="default" radius="sm" ff="monospace">
                  {employeeCode}
                </Badge>
              )}
              <Badge
                data-testid="employee-form-version"
                variant="light"
                color="teal"
                radius="sm"
                ff="monospace"
              >
                {t.versionLockLabel}: v{versionLock}
              </Badge>
            </Group>
          )}
        </Group>

        {staleConflict && <StaleVersionBanner onReload={loadRecord} reloading={loading} />}

        {error && (
          <Alert color="red" variant="light">
            <Text size="xs">{error}</Text>
          </Alert>
        )}

        {loading ? (
          <Paper withBorder p="xl">
            <Text size="xs" c="dimmed" ta="center">
              {t.loadingRecord}
            </Text>
          </Paper>
        ) : (
          <Paper withBorder p="lg" component="form" onSubmit={handleSubmit}>
            <Stack gap="md">
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                {mode === "create" && (
                  <TextInput
                    id="employee-code"
                    name="employee_code"
                    size="xs"
                    label={t.fieldEmployeeCode}
                    value={employeeCode}
                    onChange={(e) => {
                      setEmployeeCode(e.currentTarget.value);
                      resetCreateKey();
                    }}
                    placeholder="EMP-099"
                    required
                    withAsterisk={false}
                    styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
                  />
                )}

                <TextInput
                  id="employee-full-name"
                  name="full_name"
                  size="xs"
                  label={t.fieldFullName}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.currentTarget.value);
                    resetCreateKey();
                  }}
                  placeholder="An Nguyen"
                  required
                  withAsterisk={false}
                />

                <TextInput
                  id="employee-email"
                  name="email"
                  size="xs"
                  type="email"
                  label={t.emailLabel}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.currentTarget.value);
                    resetCreateKey();
                  }}
                  placeholder="staff@company.dev"
                  required
                  withAsterisk={false}
                />

                <NativeSelect
                  id="employee-branch"
                  size="xs"
                  label={t.branchLabel}
                  value={branchId}
                  data={branchOptions}
                  onChange={(e) => {
                    setBranchId(e.currentTarget.value);
                    resetCreateKey();
                  }}
                />

                <TextInput
                  id="employee-department"
                  name="department"
                  size="xs"
                  label={t.fieldDepartment}
                  value={department}
                  onChange={(e) => {
                    setDepartment(e.currentTarget.value);
                    resetCreateKey();
                  }}
                  placeholder="Operations"
                  required
                  withAsterisk={false}
                />

                <TextInput
                  id="employee-job-title"
                  name="job_title"
                  size="xs"
                  label={t.fieldJobTitle}
                  value={jobTitle}
                  onChange={(e) => {
                    setJobTitle(e.currentTarget.value);
                    resetCreateKey();
                  }}
                  placeholder="Specialist"
                  required
                  withAsterisk={false}
                />

                <NumberInput
                  id="employee-salary"
                  name="monthly_salary_cents"
                  size="xs"
                  label={t.fieldMonthlySalaryUsd}
                  min={0}
                  step={0.01}
                  decimalScale={2}
                  hideControls
                  value={salaryDollars}
                  onChange={(val) => {
                    setSalaryDollars(String(val));
                    resetCreateKey();
                  }}
                  required
                  withAsterisk={false}
                  styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
                />

                {mode === "edit" && (
                  <NativeSelect
                    id="employee-status"
                    size="xs"
                    label={t.colStatus}
                    value={status}
                    data={statusOptions}
                    onChange={(e) => setStatus(e.currentTarget.value)}
                  />
                )}
              </SimpleGrid>

              <Divider />

              <Group justify="flex-end" gap="xs">
                <Button component={Link} to={APP_ROUTES.ADMIN_HRM} variant="default" size="xs">
                  {t.actionCancel}
                </Button>
                <Button
                  type="submit"
                  size="xs"
                  loading={saving}
                  disabled={saving}
                  data-testid="submit-employee-form"
                >
                  {saving ? t.saving : mode === "create" ? t.hrmAddEmployee : t.actionSave}
                </Button>
              </Group>
            </Stack>
          </Paper>
        )}
      </Stack>
    </Box>
  );
}
