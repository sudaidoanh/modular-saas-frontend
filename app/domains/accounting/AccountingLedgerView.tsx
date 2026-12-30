import React, { useCallback, useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import {
  Alert,
  Badge,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  Title,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { AlertTriangle, Calendar, CheckCircle2, ShieldAlert } from "lucide-react";
import { accountingApi, generateIdempotencyKey } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PAGINATION, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  AccountingPeriodLock,
  FinancialStatements,
  JournalEntry,
  TrialBalance,
} from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { AccountingPeriodsPanel } from "./AccountingPeriodsPanel";
import { AccountingStatementsPanel } from "./AccountingStatementsPanel";
import { AccountingTrialBalancePanel } from "./AccountingTrialBalancePanel";

type AccountingTab = "trial_balance" | "pnl" | "balance_sheet" | "period_locks";

export function AccountingLedgerView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard } = useOutletContext<AdminOutletContext>();
  const canRead = dashboard.actor.permissions.includes(PERMISSIONS.ACCOUNTING_READ);
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.ACCOUNTING_WRITE);

  const [activeTab, setActiveTab] = useState<AccountingTab>("trial_balance");
  const [filterBranchId, setFilterBranchId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [data, setData] = useState<TrialBalance | null>(null);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [journalsTotal, setJournalsTotal] = useState(0);
  const [journalsPage, setJournalsPage] = useState(1);
  const [journalsPageSize, setJournalsPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [statements, setStatements] = useState<FinancialStatements | null>(null);
  const [periodLocks, setPeriodLocks] = useState<AccountingPeriodLock[]>([]);
  const [lockMonth, setLockMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [lockBusy, setLockBusy] = useState(false);

  const [description, setDescription] = useState("Office Utilities Settlement");
  const [debitAccount, setDebitAccount] = useState("5200");
  const [creditAccount, setCreditAccount] = useState("1120");
  const [amountDollars, setAmountDollars] = useState("150");
  const [journalIdempotencyKey, setJournalIdempotencyKey] = useState(() =>
    generateIdempotencyKey("journal-post")
  );
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const pendingLockKeysRef = useRef<Map<string, string>>(new Map());

  const resetJournalKey = () => {
    setJournalIdempotencyKey(generateIdempotencyKey("journal-post"));
  };

  const loadReports = useCallback(async () => {
    if (!token || !canRead) return;
    setError("");
    const params = {
      branchId: filterBranchId || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    };
    const [tb, fs] = await Promise.all([
      accountingApi.trialBalance(token, params),
      accountingApi.financialStatements(token, params),
    ]);
    setData(tb);
    setStatements(fs);
  }, [token, canRead, filterBranchId, dateFrom, dateTo]);

  const loadJournals = useCallback(async () => {
    if (!token || !canRead) return;
    const res = await accountingApi.listJournalsPaginated(token, {
      branchId: filterBranchId || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page: journalsPage,
      pageSize: journalsPageSize,
    });
    setJournals(res.items);
    setJournalsTotal(res.total);
  }, [token, canRead, filterBranchId, dateFrom, dateTo, journalsPage, journalsPageSize]);

  const loadPeriodLocks = useCallback(async () => {
    if (!token || !canRead) return;
    setPeriodLocks(await accountingApi.listPeriodLocks(token));
  }, [token, canRead]);

  useEffect(() => {
    if (!canRead) return;
    loadReports().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [canRead, loadReports]);

  useEffect(() => {
    if (!canRead) return;
    loadJournals().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [canRead, loadJournals]);

  useEffect(() => {
    if (!canRead) return;
    loadPeriodLocks().catch((e: unknown) =>
      setError(e instanceof Error ? e.message : "Failed to load period locks")
    );
  }, [canRead, loadPeriodLocks]);

  if (!canRead) {
    return (
      <Stack gap="md">
        <Stack gap={2}>
          <Title order={1} size="h2">
            {t.accountingTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.accountingSubtitle}
          </Text>
        </Stack>
        <Alert
          data-testid="accounting-permission-denied"
          color="yellow"
          variant="light"
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
        >
          <Text size="xs">
            {t.permissionRequiredPrefix}{" "}
            <Text span ff="monospace" fw={600}>
              {PERMISSIONS.ACCOUNTING_READ}
            </Text>{" "}
            {t.accountingPermissionRequiredSuffix}
          </Text>
        </Alert>
      </Stack>
    );
  }

  async function postManual(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setMsg("");
    const cents = Math.round(Number(amountDollars) * 100);
    try {
      await accountingApi.postManualJournal(
        token,
        {
          description,
          branch_id:
            filterBranchId || dashboard.actor.branch_scope_id || dashboard.branches[0]?.id || null,
          lines: [
            { account_code: debitAccount, debit_cents: cents, credit_cents: 0, memo: description },
            { account_code: creditAccount, debit_cents: 0, credit_cents: cents, memo: description },
          ],
        },
        journalIdempotencyKey
      );
      setJournalIdempotencyKey(generateIdempotencyKey("journal-post"));
      setMsg("Balanced Double-Entry journal posted!");
      await Promise.all([loadReports(), loadJournals()]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to post journal");
    }
  }

  async function onLockPeriod(periodMonth: string) {
    if (!token || !periodMonth) return;
    let idempotencyKey = pendingLockKeysRef.current.get(periodMonth);
    if (!idempotencyKey) {
      idempotencyKey = generateIdempotencyKey(`period-lock-${periodMonth}`);
      pendingLockKeysRef.current.set(periodMonth, idempotencyKey);
    }

    setLockBusy(true);
    setError("");
    setMsg("");
    try {
      const locked = await accountingApi.lockPeriod(token, periodMonth, idempotencyKey);
      pendingLockKeysRef.current.delete(periodMonth);
      setMsg(`Locked accounting period ${locked.period_month}.`);
      await loadPeriodLocks();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to lock period");
    } finally {
      setLockBusy(false);
    }
  }

  async function onUnlockPeriod(periodMonth: string) {
    if (!token) return;
    setLockBusy(true);
    setError("");
    setMsg("");
    try {
      await accountingApi.unlockPeriod(token, periodMonth);
      setMsg(`Unlocked accounting period ${periodMonth}.`);
      await loadPeriodLocks();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to unlock period");
    } finally {
      setLockBusy(false);
    }
  }

  const branchOptions = [
    { value: "", label: t.allBranches },
    ...dashboard.branches.map((branch) => ({
      value: branch.id,
      label: `${branch.name} (${branch.code})`,
    })),
  ];

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
        <Stack gap={2}>
          <Title order={1} size="h2">
            {t.accountingTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.accountingSubtitle}
          </Text>
        </Stack>
        {data && (
          <Badge
            variant="light"
            color={data.balanced ? "teal" : "red"}
            size="md"
            radius="xl"
            leftSection={
              data.balanced ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {data.balanced ? t.accountingBalanced : t.accountingUnbalanced}
          </Badge>
        )}
      </Group>

      <Paper withBorder p="md">
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
          <NativeSelect
            id="accounting-filter-branch"
            data-testid="accounting-filter-branch"
            size="xs"
            label={t.branchLabel}
            value={filterBranchId}
            data={branchOptions}
            onChange={(e) => {
              setFilterBranchId(e.currentTarget.value);
              setJournalsPage(1);
              resetJournalKey();
            }}
          />
          <DateInput
            id="accounting-filter-date-from"
            data-testid="accounting-filter-date-from"
            size="xs"
            label={t.fieldDateFrom}
            valueFormat="YYYY-MM-DD"
            placeholder="YYYY-MM-DD"
            clearable
            leftSection={<Calendar className="h-3.5 w-3.5" aria-hidden="true" />}
            value={dateFrom || null}
            onChange={(val) => {
              setDateFrom(val ?? "");
              setJournalsPage(1);
            }}
          />
          <DateInput
            id="accounting-filter-date-to"
            data-testid="accounting-filter-date-to"
            size="xs"
            label={t.fieldDateTo}
            valueFormat="YYYY-MM-DD"
            placeholder="YYYY-MM-DD"
            clearable
            leftSection={<Calendar className="h-3.5 w-3.5" aria-hidden="true" />}
            value={dateTo || null}
            onChange={(val) => {
              setDateTo(val ?? "");
              setJournalsPage(1);
            }}
          />
        </SimpleGrid>
      </Paper>

      {msg && (
        <Alert color="teal" variant="light">
          <Text size="xs">{msg}</Text>
        </Alert>
      )}
      {error && (
        <Alert color="red" variant="light">
          <Text size="xs">{error}</Text>
        </Alert>
      )}

      <Tabs
        value={activeTab}
        onChange={(val) => {
          if (val) setActiveTab(val as AccountingTab);
        }}
        keepMounted={false}
      >
        <Tabs.List aria-label={t.accountingTitle}>
          <Tabs.Tab value="trial_balance">{t.accountingTabTrialBalance}</Tabs.Tab>
          <Tabs.Tab value="pnl">{t.accountingTabPnL}</Tabs.Tab>
          <Tabs.Tab value="balance_sheet">{t.accountingTabBalanceSheet}</Tabs.Tab>
          <Tabs.Tab
            value="period_locks"
            rightSection={
              periodLocks.length > 0 ? (
                <Badge size="xs" variant="light" circle>
                  {periodLocks.length}
                </Badge>
              ) : undefined
            }
          >
            {t.accountingTabPeriodLocks}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="trial_balance" pt="md">
          {data && (
            <AccountingTrialBalancePanel
              data={data}
              journals={journals}
              journalsTotal={journalsTotal}
              journalsPage={journalsPage}
              journalsPageSize={journalsPageSize}
              canWrite={canWrite}
              description={description}
              debitAccount={debitAccount}
              creditAccount={creditAccount}
              amountDollars={amountDollars}
              onDescriptionChange={(v) => {
                setDescription(v);
                resetJournalKey();
              }}
              onDebitAccountChange={(v) => {
                setDebitAccount(v);
                resetJournalKey();
              }}
              onCreditAccountChange={(v) => {
                setCreditAccount(v);
                resetJournalKey();
              }}
              onAmountDollarsChange={(v) => {
                setAmountDollars(v);
                resetJournalKey();
              }}
              onJournalsPageChange={setJournalsPage}
              onJournalsPageSizeChange={(nextSize) => {
                setJournalsPageSize(nextSize);
                setJournalsPage(1);
              }}
              onPostManual={postManual}
            />
          )}
        </Tabs.Panel>

        <Tabs.Panel value="pnl" pt="md">
          {statements && <AccountingStatementsPanel mode="pnl" statements={statements} />}
        </Tabs.Panel>

        <Tabs.Panel value="balance_sheet" pt="md">
          {statements && <AccountingStatementsPanel mode="balance_sheet" statements={statements} />}
        </Tabs.Panel>

        <Tabs.Panel value="period_locks" pt="md">
          <AccountingPeriodsPanel
            canWrite={canWrite}
            periodLocks={periodLocks}
            lockMonth={lockMonth}
            lockBusy={lockBusy}
            onLockMonthChange={setLockMonth}
            onLockPeriod={onLockPeriod}
            onUnlockPeriod={onUnlockPeriod}
          />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
