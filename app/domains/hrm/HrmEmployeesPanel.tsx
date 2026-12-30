import { Link } from "react-router";
import { Button, Group, Paper, Stack, Table, Text } from "@mantine/core";
import { Eye, Pencil, Trash2, Users } from "lucide-react";
import { PAGINATION_LIMITS, adminHrmDetailPath, adminHrmEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Employee } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { StatusBadge } from "~/core/ui/StatusBadge";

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
    <Stack gap="sm">
      <Paper withBorder p={0} style={{ overflow: "hidden" }}>
        <Table.ScrollContainer minWidth={780}>
          <Table striped highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colCode}</Table.Th>
                <Table.Th>{t.colEmployee}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colBranch}</Table.Th>
                <Table.Th>{t.colDepartmentTitle}</Table.Th>
                <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                  {t.colMonthlySalary}
                </Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colStatus}</Table.Th>
                <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                  {t.colActions}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {employees.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={7} ta="center" py="lg" c="dimmed">
                    —
                  </Table.Td>
                </Table.Tr>
              ) : (
                employees.map((emp) => {
                  const isBusy = busyId === emp.id;

                  return (
                    <Table.Tr key={emp.id} data-testid={`employee-row-${emp.id}`}>
                      <Table.Td ff="monospace" fw={600} c="teal" style={{ whiteSpace: "nowrap" }}>
                        {emp.employee_code}
                      </Table.Td>
                      <Table.Td>
                        <Group gap={6} wrap="nowrap">
                          <Users className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                          <Text size="xs" fw={500} truncate>
                            {emp.full_name}
                          </Text>
                        </Group>
                        <Text size="xs" c="dimmed" truncate>
                          {emp.email}
                        </Text>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>{emp.branch_name}</Table.Td>
                      <Table.Td>
                        <Text size="xs">
                          {emp.department} · {emp.job_title}
                        </Text>
                      </Table.Td>
                      <Table.Td ta="right" ff="monospace" fw={600} style={{ whiteSpace: "nowrap" }}>
                        {formatMoney(emp.monthly_salary_cents)}
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <StatusBadge value={emp.status} size="xs" />
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                        <Group gap={4} justify="flex-end" wrap="nowrap">
                          <Button
                            component={Link}
                            to={adminHrmDetailPath(emp.id)}
                            data-testid={`view-employee-${emp.id}`}
                            variant="default"
                            size="compact-xs"
                            leftSection={<Eye className="h-3 w-3" aria-hidden="true" />}
                          >
                            {t.viewDetail}
                          </Button>
                          {canWrite && (
                            <>
                              <Button
                                component={Link}
                                to={adminHrmEditPath(emp.id)}
                                data-testid={`edit-employee-${emp.id}`}
                                variant="default"
                                size="compact-xs"
                                leftSection={<Pencil className="h-3 w-3" aria-hidden="true" />}
                              >
                                {t.editRecord}
                              </Button>
                              <Button
                                type="button"
                                data-testid={`delete-employee-${emp.id}`}
                                aria-label={`Delete employee ${emp.full_name}`}
                                color="red"
                                variant="light"
                                size="compact-xs"
                                disabled={isBusy}
                                leftSection={<Trash2 className="h-3 w-3" aria-hidden="true" />}
                                onClick={() => onRequestDelete(emp)}
                              >
                                {t.actionDelete}
                              </Button>
                            </>
                          )}
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  );
                })
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={total}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </Stack>
  );
}
