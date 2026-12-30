import React from "react";
import {
  Badge,
  Button,
  Divider,
  Grid,
  Group,
  NativeSelect,
  NumberInput,
  Paper,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Plus } from "lucide-react";
import { PAGINATION_LIMITS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { JournalEntry, TrialBalance } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { StatusBadge } from "~/core/ui/StatusBadge";

interface AccountingTrialBalancePanelProps {
  data: TrialBalance;
  journals: JournalEntry[];
  journalsTotal: number;
  journalsPage: number;
  journalsPageSize: number;
  canWrite: boolean;
  description: string;
  debitAccount: string;
  creditAccount: string;
  amountDollars: string;
  onDescriptionChange: (value: string) => void;
  onDebitAccountChange: (value: string) => void;
  onCreditAccountChange: (value: string) => void;
  onAmountDollarsChange: (value: string) => void;
  onJournalsPageChange: (nextPage: number) => void;
  onJournalsPageSizeChange: (nextSize: number) => void;
  onPostManual: (e: React.FormEvent) => void;
}

export function AccountingTrialBalancePanel({
  data,
  journals,
  journalsTotal,
  journalsPage,
  journalsPageSize,
  canWrite,
  description,
  debitAccount,
  creditAccount,
  amountDollars,
  onDescriptionChange,
  onDebitAccountChange,
  onCreditAccountChange,
  onAmountDollarsChange,
  onJournalsPageChange,
  onJournalsPageSizeChange,
  onPostManual,
}: AccountingTrialBalancePanelProps) {
  const { t } = useLocale();

  const debitOptions = data.trial_balance.map((a) => ({
    value: a.code,
    label: `DR ${a.code} ${a.name}`,
  }));
  const creditOptions = data.trial_balance.map((a) => ({
    value: a.code,
    label: `CR ${a.code} ${a.name}`,
  }));

  return (
    <Stack gap="lg">
      <Paper withBorder p={0} style={{ overflow: "hidden" }}>
        <Group px="md" py="sm" justify="space-between">
          <Title order={2} size="h5">
            {t.accountingTrialBalance}
          </Title>
        </Group>
        <Divider />
        <Table.ScrollContainer minWidth={660}>
          <Table striped highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colCode}</Table.Th>
                <Table.Th>{t.colAccount}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colType}</Table.Th>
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
              {data.trial_balance.map((row) => (
                <Table.Tr key={row.code}>
                  <Table.Td ff="monospace" fw={600} c="teal" style={{ whiteSpace: "nowrap" }}>
                    {row.code}
                  </Table.Td>
                  <Table.Td fw={500}>{row.name}</Table.Td>
                  <Table.Td style={{ whiteSpace: "nowrap" }}>
                    <StatusBadge value={row.account_type} kind="accountType" size="xs" />
                  </Table.Td>
                  <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                    {formatMoney(row.total_debit_cents)}
                  </Table.Td>
                  <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                    {formatMoney(row.total_credit_cents)}
                  </Table.Td>
                  <Table.Td ta="right" ff="monospace" fw={600} style={{ whiteSpace: "nowrap" }}>
                    {formatMoney(row.net_balance_cents)}
                  </Table.Td>
                </Table.Tr>
              ))}
              <Table.Tr fw={700} bg="var(--mantine-color-default-hover)">
                <Table.Td colSpan={3}>{t.accountingTotalRow}</Table.Td>
                <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                  {formatMoney(data.total_debit_cents)}
                </Table.Td>
                <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                  {formatMoney(data.total_credit_cents)}
                </Table.Td>
                <Table.Td ta="right" ff="monospace" style={{ whiteSpace: "nowrap" }}>
                  $0.00
                </Table.Td>
              </Table.Tr>
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      {canWrite && (
        <Paper withBorder p="md" component="form" onSubmit={onPostManual}>
          <Stack gap="sm">
            <Title order={2} size="h5">
              {t.accountingPostManual}
            </Title>
            <Grid gutter="sm" align="flex-end">
              <Grid.Col span={{ base: 12, md: 6 }}>
                <TextInput
                  size="xs"
                  label={t.colDescription}
                  value={description}
                  onChange={(e) => onDescriptionChange(e.currentTarget.value)}
                  required
                  withAsterisk={false}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                <NumberInput
                  size="xs"
                  label={t.colAmount}
                  miw={140}
                  min={0}
                  step={0.01}
                  decimalScale={2}
                  hideControls
                  value={amountDollars}
                  onChange={(val) => onAmountDollarsChange(String(val))}
                  required
                  withAsterisk={false}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                <Button
                  type="submit"
                  size="xs"
                  fullWidth
                  leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t.accountingPostBtn}
                </Button>
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <NativeSelect
                  size="xs"
                  label={t.colDebit}
                  value={debitAccount}
                  data={debitOptions}
                  onChange={(e) => onDebitAccountChange(e.currentTarget.value)}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <NativeSelect
                  size="xs"
                  label={t.colCredit}
                  value={creditAccount}
                  data={creditOptions}
                  onChange={(e) => onCreditAccountChange(e.currentTarget.value)}
                />
              </Grid.Col>
            </Grid>
          </Stack>
        </Paper>
      )}

      <Paper withBorder p="md">
        <Stack gap="sm">
          <Title order={2} size="h5">
            {t.accountingRecentEntries} ({journalsTotal})
          </Title>
          {journals.length === 0 ? (
            <Text size="xs" c="dimmed" ta="center" py="md">
              —
            </Text>
          ) : (
            <Stack gap={0}>
              {journals.map((entry, idx) => (
                <React.Fragment key={entry.id}>
                  {idx > 0 && <Divider />}
                  <Group justify="space-between" wrap="wrap" gap="xs" py="xs">
                    <Group gap="xs" wrap="wrap">
                      <Text size="xs" ff="monospace" fw={600}>
                        {entry.entry_number}
                      </Text>
                      <Badge variant="light" color="gray" size="xs" radius="sm">
                        {entry.reference_type}
                      </Badge>
                      <Text size="xs">{entry.description}</Text>
                    </Group>
                    <Text size="xs" ff="monospace" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                      DR {formatMoney(entry.total_debit_cents)} / CR{" "}
                      {formatMoney(entry.total_credit_cents)}
                    </Text>
                  </Group>
                </React.Fragment>
              ))}
            </Stack>
          )}

          <PaginationBar
            page={journalsPage}
            pageSize={journalsPageSize}
            total={journalsTotal}
            maxPage={PAGINATION_LIMITS.MAX_PAGE}
            pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
            onPageChange={onJournalsPageChange}
            onPageSizeChange={onJournalsPageSizeChange}
          />
        </Stack>
      </Paper>
    </Stack>
  );
}
