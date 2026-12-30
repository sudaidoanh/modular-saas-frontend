import React, { useCallback, useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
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
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.accountingTitle}</h1>
          <p className="text-xs text-stone-500">{t.accountingSubtitle}</p>
        </div>
        <div
          data-testid="accounting-permission-denied"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-950"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            {t.permissionRequiredPrefix}{" "}
            <span className="font-mono font-semibold">{PERMISSIONS.ACCOUNTING_READ}</span>{" "}
            {t.accountingPermissionRequiredSuffix}
          </p>
        </div>
      </div>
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

  const tabs: Array<{ id: AccountingTab; label: string; count?: number }> = [
    { id: "trial_balance", label: t.accountingTabTrialBalance },
    { id: "pnl", label: t.accountingTabPnL },
    { id: "balance_sheet", label: t.accountingTabBalanceSheet },
    { id: "period_locks", label: t.accountingTabPeriodLocks, count: periodLocks.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.accountingTitle}</h1>
          <p className="text-xs text-stone-500">{t.accountingSubtitle}</p>
        </div>
        {data && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-semibold ${
              data.balanced ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-800"
            }`}
          >
            {data.balanced ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            {data.balanced ? t.accountingBalanced : t.accountingUnbalanced}
          </span>
        )}
      </div>

      <section className="grid items-end gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="accounting-filter-branch"
            className="mb-1 block text-[11px] font-medium text-stone-600"
          >
            {t.branchLabel}
          </label>
          <select
            id="accounting-filter-branch"
            data-testid="accounting-filter-branch"
            value={filterBranchId}
            onChange={(e) => {
              setFilterBranchId(e.target.value);
              setJournalsPage(1);
              resetJournalKey();
            }}
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">{t.allBranches}</option>
            {dashboard.branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name} ({branch.code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="accounting-filter-date-from"
            className="mb-1 block text-[11px] font-medium text-stone-600"
          >
            Date From
          </label>
          <input
            id="accounting-filter-date-from"
            data-testid="accounting-filter-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setJournalsPage(1);
            }}
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
          />
        </div>
        <div>
          <label
            htmlFor="accounting-filter-date-to"
            className="mb-1 block text-[11px] font-medium text-stone-600"
          >
            Date To
          </label>
          <input
            id="accounting-filter-date-to"
            data-testid="accounting-filter-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setJournalsPage(1);
            }}
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
          />
        </div>
      </section>

      <div
        role="tablist"
        aria-label="Accounting Reports"
        className="flex flex-wrap gap-2 border-b border-stone-200 pb-2"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? "bg-stone-900 text-white"
                  : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    isActive ? "bg-white/20 text-white" : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {activeTab === "trial_balance" && data && (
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

      {activeTab === "pnl" && statements && (
        <AccountingStatementsPanel mode="pnl" statements={statements} />
      )}

      {activeTab === "balance_sheet" && statements && (
        <AccountingStatementsPanel mode="balance_sheet" statements={statements} />
      )}

      {activeTab === "period_locks" && (
        <AccountingPeriodsPanel
          canWrite={canWrite}
          periodLocks={periodLocks}
          lockMonth={lockMonth}
          lockBusy={lockBusy}
          onLockMonthChange={setLockMonth}
          onLockPeriod={onLockPeriod}
          onUnlockPeriod={onUnlockPeriod}
        />
      )}
    </div>
  );
}
