import React from "react";
import {
  Alert,
  Button,
  Divider,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { MonthPickerInput } from "@mantine/dates";
import { Calendar, Play } from "lucide-react";
import { PAGINATION_LIMITS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch, PayrollRun } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { StatusBadge } from "~/core/ui/StatusBadge";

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

  const branchOptions = branches.map((b) => ({
    value: b.id,
    label: `${b.name} (${b.code})`,
  }));

  return (
    <Stack gap="md" component="section">
      <Stack gap={2}>
        <Title order={2} size="h4">
          {t.payrollTitle}
        </Title>
        <Text size="xs" c="dimmed">
          {t.payrollSubtitle}
        </Text>
      </Stack>

      {payrollNotice && (
        <Alert data-testid="payroll-notice" color="teal" variant="light">
          <Text size="xs">{payrollNotice}</Text>
        </Alert>
      )}

      {canWrite && (
        <Paper withBorder p="md" component="form" onSubmit={onRunPayroll}>
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm" style={{ alignItems: "flex-end" }}>
            <MonthPickerInput
              id="payroll-month"
              label={t.payrollMonthLabel}
              valueFormat="YYYY-MM"
              placeholder="YYYY-MM"
              size="xs"
              leftSection={<Calendar className="h-3.5 w-3.5" aria-hidden="true" />}
              value={payMonth ? `${payMonth}-01` : null}
              onChange={(val) => onPayMonthChange(val ? val.slice(0, 7) : "")}
            />
            <NativeSelect
              id="payroll-branch"
              aria-label="Payroll Branch"
              label={t.branchLabel}
              size="xs"
              value={payrollBranchId}
              data={branchOptions}
              onChange={(e) => onPayrollBranchIdChange(e.currentTarget.value)}
            />
            <Button
              type="submit"
              size="xs"
              disabled={payrollBusy || !payMonth}
              leftSection={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.payrollRunBtn}
            </Button>
          </SimpleGrid>
        </Paper>
      )}

      <Paper withBorder p={0} style={{ overflow: "hidden" }}>
        <Group px="md" py="sm">
          <Text size="xs" fw={600}>
            {t.payrollHistoryTitle}
          </Text>
        </Group>
        <Divider />
        <Table.ScrollContainer minWidth={640}>
          <Table striped highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.fieldPeriodMonth}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colBranch}</Table.Th>
                <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                  {t.colEmployee}
                </Table.Th>
                <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                  {t.colMonthlySalary}
                </Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.dashboardPanelAccounting}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colStatus}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {payrollRuns.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={6} ta="center" py="lg" c="dimmed">
                    —
                  </Table.Td>
                </Table.Tr>
              ) : (
                payrollRuns.map((run) => (
                  <Table.Tr key={run.id}>
                    <Table.Td ff="monospace" fw={600} style={{ whiteSpace: "nowrap" }}>
                      {run.pay_month}
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>{run.branch_name}</Table.Td>
                    <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                      {run.employee_count}
                    </Table.Td>
                    <Table.Td ta="right" ff="monospace" fw={600} style={{ whiteSpace: "nowrap" }}>
                      {formatMoney(run.total_salary_cents)}
                    </Table.Td>
                    <Table.Td ff="monospace" c="teal" style={{ whiteSpace: "nowrap" }}>
                      {run.entry_number || run.journal_entry_id}
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <StatusBadge value={run.status} size="xs" />
                    </Table.Td>
                  </Table.Tr>
                ))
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
