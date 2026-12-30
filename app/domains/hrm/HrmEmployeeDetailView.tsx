import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Box,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { ArrowLeft, Pencil, Trash2, Users } from "lucide-react";
import { hrmApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, PERMISSIONS, adminHrmEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Employee } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function HrmEmployeeDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t, locale } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.HRM_WRITE);

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadEmployee = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setEmployee(await hrmApi.getEmployeeById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load employee");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadEmployee();
  }, [loadEmployee]);

  async function confirmDelete() {
    if (!token || !employee) return;
    setDeleting(true);
    setError("");
    try {
      await hrmApi.deleteEmployee(token, employee.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_HRM);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete employee");
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Box maw={768} mx="auto">
      <Stack gap="lg">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Button
            component={Link}
            to={APP_ROUTES.ADMIN_HRM}
            variant="subtle"
            size="xs"
            leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.backToList}
          </Button>

          {employee && canWrite && (
            <Group gap="xs">
              <Button
                component={Link}
                to={adminHrmEditPath(employee.id)}
                data-testid="detail-edit-employee"
                variant="default"
                size="xs"
                leftSection={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.editRecord}
              </Button>
              <Button
                type="button"
                data-testid="detail-delete-employee"
                color="red"
                variant="light"
                size="xs"
                leftSection={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => setConfirmOpen(true)}
              >
                {t.actionDelete}
              </Button>
            </Group>
          )}
        </Group>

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
        ) : !employee ? (
          <Paper withBorder p="xl">
            <Text size="xs" c="dimmed" ta="center">
              {t.recordNotFound}
            </Text>
          </Paper>
        ) : (
          <Paper withBorder p="lg">
            <Stack gap="md">
              <Group gap="xs" wrap="wrap">
                <Badge variant="default" radius="sm" ff="monospace">
                  {employee.employee_code}
                </Badge>
                <Badge
                  data-testid="employee-detail-version"
                  variant="light"
                  color="teal"
                  radius="sm"
                  ff="monospace"
                >
                  {t.versionLockLabel}: v{employee.version_lock}
                </Badge>
                <StatusBadge value={employee.status} size="sm" />
              </Group>

              <Group gap="xs" align="center">
                <Users className="h-6 w-6 opacity-60" aria-hidden="true" />
                <Title order={1} size="h2">
                  {employee.full_name}
                </Title>
              </Group>

              <Paper withBorder p="md" bg="var(--mantine-color-default-hover)">
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <Stack gap={2}>
                    <Text size="xs" fw={500} tt="uppercase" c="dimmed">
                      {t.emailLabel}
                    </Text>
                    <Text size="xs" ff="monospace" fw={500}>
                      {employee.email}
                    </Text>
                  </Stack>
                  <Stack gap={2}>
                    <Text size="xs" fw={500} tt="uppercase" c="dimmed">
                      {t.branchLabel}
                    </Text>
                    <Text size="sm" fw={500}>
                      {employee.branch_name}
                    </Text>
                  </Stack>
                  <Stack gap={2}>
                    <Text size="xs" fw={500} tt="uppercase" c="dimmed">
                      {t.fieldDepartment}
                    </Text>
                    <Text size="sm" fw={500}>
                      {employee.department}
                    </Text>
                  </Stack>
                  <Stack gap={2}>
                    <Text size="xs" fw={500} tt="uppercase" c="dimmed">
                      {t.fieldJobTitle}
                    </Text>
                    <Text size="sm" fw={500}>
                      {employee.job_title}
                    </Text>
                  </Stack>
                  <Stack gap={2}>
                    <Text size="xs" fw={500} tt="uppercase" c="dimmed">
                      {t.colMonthlySalary}
                    </Text>
                    <Text size="sm" ff="monospace" fw={700}>
                      {formatMoney(employee.monthly_salary_cents)}
                    </Text>
                  </Stack>
                  <Stack gap={2}>
                    <Text size="xs" fw={500} tt="uppercase" c="dimmed">
                      {t.fieldHiredAt}
                    </Text>
                    <Text size="xs" ff="monospace">
                      {formatLocalizedDateTime(employee.hired_at, locale, false)}
                    </Text>
                  </Stack>
                </SimpleGrid>
              </Paper>
            </Stack>
          </Paper>
        )}

        <ConfirmDangerModal
          open={confirmOpen}
          variant="danger"
          title={t.dangerDeleteTitle}
          description={
            employee
              ? `${employee.full_name} (${employee.employee_code}) — ${t.dangerDeleteDesc}`
              : ""
          }
          confirmLabel={t.actionDelete}
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setConfirmOpen(false)}
        />
      </Stack>
    </Box>
  );
}
