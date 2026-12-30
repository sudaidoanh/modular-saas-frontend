import React from "react";
import {
  Badge,
  Card,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { FinancialStatements, StatementAccountLine } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { translateEnum } from "~/core/ui/StatusBadge";

function StatementAccountsTable({
  title,
  accounts,
  totalLabel,
  totalCents,
  extraRows,
}: {
  title: string;
  accounts: StatementAccountLine[];
  totalLabel: string;
  totalCents: number;
  extraRows?: React.ReactNode;
}) {
  const { t } = useLocale();

  return (
    <Paper withBorder p={0} style={{ overflow: "hidden" }}>
      <Group px="md" py="sm">
        <Title order={2} size="h5">
          {title}
        </Title>
      </Group>
      <Divider />
      <Table.ScrollContainer minWidth={560}>
        <Table striped highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colCode}</Table.Th>
              <Table.Th>{t.colAccount}</Table.Th>
              <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                {t.colDebit}
              </Table.Th>
              <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                {t.colCredit}
              </Table.Th>
              <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                {t.colNet}
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {accounts.length === 0 ? (
              <Table.Tr>
                <Table.Td colSpan={5} c="dimmed">
                  —
                </Table.Td>
              </Table.Tr>
            ) : (
              accounts.map((row) => (
                <Table.Tr key={row.code}>
                  <Table.Td ff="monospace" fw={600} c="teal" style={{ whiteSpace: "nowrap" }}>
                    {row.code}
                  </Table.Td>
                  <Table.Td fw={500}>{row.name}</Table.Td>
                  <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                    {formatMoney(row.debit_cents)}
                  </Table.Td>
                  <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                    {formatMoney(row.credit_cents)}
                  </Table.Td>
                  <Table.Td
                    ta="right"
                    ff="monospace"
                    fw={600}
                    c={row.balance_cents < 0 ? "orange" : undefined}
                    style={{ whiteSpace: "nowrap" }}
                  >
                    {formatMoney(row.balance_cents)}
                  </Table.Td>
                </Table.Tr>
              ))
            )}
            {extraRows}
            <Table.Tr fw={700} bg="var(--mantine-color-default-hover)">
              <Table.Td colSpan={4}>{totalLabel}</Table.Td>
              <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                {formatMoney(totalCents)}
              </Table.Td>
            </Table.Tr>
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  );
}

interface AccountingStatementsPanelProps {
  mode: "pnl" | "balance_sheet";
  statements: FinancialStatements;
}

export function AccountingStatementsPanel({ mode, statements }: AccountingStatementsPanelProps) {
  const { t } = useLocale();

  if (mode === "pnl") {
    return (
      <Stack gap="lg">
        <Paper withBorder p="md" data-testid="pnl-net-income-card">
          <Group justify="space-between" align="center" wrap="wrap" gap="md">
            <Stack gap={2}>
              <Text size="xs" fw={500} c="dimmed">
                {t.accountingNetIncome}
              </Text>
              <Text
                ff="monospace"
                fw={700}
                fz={28}
                c={statements.profit_and_loss.net_income_cents >= 0 ? "teal" : "red"}
              >
                {formatMoney(statements.profit_and_loss.net_income_cents)}
              </Text>
            </Stack>
            <Group gap="xl" wrap="wrap">
              <Stack gap={2}>
                <Text size="xs" c="dimmed">
                  {t.accountingTotalRevenue}
                </Text>
                <Text ff="monospace" fw={600} size="md">
                  {formatMoney(statements.profit_and_loss.total_revenue_cents)}
                </Text>
              </Stack>
              <Stack gap={2}>
                <Text size="xs" c="dimmed">
                  {t.accountingTotalExpenses}
                </Text>
                <Text ff="monospace" fw={600} size="md">
                  {formatMoney(statements.profit_and_loss.total_expense_cents)}
                </Text>
              </Stack>
            </Group>
          </Group>
          <Text size="xs" c="dimmed" mt="xs">
            {t.accountingRevenueAccountsHint}
          </Text>
        </Paper>

        <StatementAccountsTable
          title={translateEnum("revenue", t)}
          accounts={statements.profit_and_loss.revenue_accounts}
          totalLabel={t.accountingTotalRevenue}
          totalCents={statements.profit_and_loss.total_revenue_cents}
        />

        <StatementAccountsTable
          title={translateEnum("expense", t)}
          accounts={statements.profit_and_loss.expense_accounts}
          totalLabel={t.accountingTotalExpenses}
          totalCents={statements.profit_and_loss.total_expense_cents}
        />
      </Stack>
    );
  }

  const bs = statements.balance_sheet;
  const liabilitiesAndEquityTotalCents =
    bs.total_liabilities_cents + bs.total_equity_plus_net_income_cents;

  return (
    <Stack gap="lg">
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Card withBorder p="md" data-testid="bs-total-assets">
          <Text size="xs" c="dimmed">
            {t.accountingTotalAssets}
          </Text>
          <Text ff="monospace" fw={700} fz="xl" mt={4}>
            {formatMoney(bs.total_assets_cents)}
          </Text>
        </Card>
        <Card withBorder p="md" data-testid="bs-total-liabilities-equity">
          <Text size="xs" c="dimmed">
            {t.accountingLiabilitiesEquity}
          </Text>
          <Text ff="monospace" fw={700} fz="xl" c="teal" mt={4}>
            {formatMoney(liabilitiesAndEquityTotalCents)}
          </Text>
        </Card>
        <Card withBorder p="md" style={{ display: "flex", alignItems: "center" }}>
          <Badge
            data-testid="bs-balanced-badge"
            variant="light"
            color={bs.balanced ? "teal" : "red"}
            size="md"
            radius="md"
            h="auto"
            py={6}
            style={{ whiteSpace: "normal", textAlign: "left" }}
            leftSection={
              bs.balanced ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              )
            }
          >
            {bs.balanced ? t.accountingBalancedEquation : t.accountingUnbalanced}
          </Badge>
        </Card>
      </SimpleGrid>

      <StatementAccountsTable
        title={translateEnum("asset", t)}
        accounts={bs.asset_accounts}
        totalLabel={t.accountingTotalAssets}
        totalCents={bs.total_assets_cents}
      />

      <StatementAccountsTable
        title={translateEnum("liability", t)}
        accounts={bs.liability_accounts}
        totalLabel={`${t.accountingTotalRow} (${translateEnum("liability", t)})`}
        totalCents={bs.total_liabilities_cents}
      />

      <StatementAccountsTable
        title={`${translateEnum("equity", t)} & ${t.accountingNetIncome}`}
        accounts={bs.equity_accounts}
        totalLabel={t.accountingLiabilitiesEquity}
        totalCents={liabilitiesAndEquityTotalCents}
        extraRows={
          <>
            <Table.Tr>
              <Table.Td ff="monospace" fw={600} c="teal" style={{ whiteSpace: "nowrap" }}>
                NET
              </Table.Td>
              <Table.Td fw={500}>{t.accountingNetIncome}</Table.Td>
              <Table.Td ta="right" ff="monospace">
                —
              </Table.Td>
              <Table.Td ta="right" ff="monospace">
                —
              </Table.Td>
              <Table.Td
                ta="right"
                ff="monospace"
                fw={600}
                c="teal"
                style={{ whiteSpace: "nowrap" }}
              >
                {formatMoney(bs.net_income_cents)}
              </Table.Td>
            </Table.Tr>
            <Table.Tr fw={600}>
              <Table.Td colSpan={4}>
                {translateEnum("equity", t)} + {t.accountingNetIncome}
              </Table.Td>
              <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                {formatMoney(bs.total_equity_plus_net_income_cents)}
              </Table.Td>
            </Table.Tr>
          </>
        }
      />
    </Stack>
  );
}
