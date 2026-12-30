import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { AlertTriangle, CheckCircle2, Lock, Plus, Unlock } from "lucide-react";
import { accountingApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  AccountingPeriodLock,
  FinancialStatements,
  StatementAccountLine,
  TrialBalance,
} from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

type AccountingTab = "trial_balance" | "pnl" | "balance_sheet" | "period_locks";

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
  return (
    <section className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
      <div className="border-b border-stone-200 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
      </div>
      <table className="w-full text-left text-xs">
        <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
          <tr>
            <th className="px-4 py-2.5">Code</th>
            <th className="px-4 py-2.5">Account</th>
            <th className="px-4 py-2.5 text-right">Debit</th>
            <th className="px-4 py-2.5 text-right">Credit</th>
            <th className="px-4 py-2.5 text-right">Balance</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {accounts.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-3 text-stone-400">
                No posted activity in this section.
              </td>
            </tr>
          ) : (
            accounts.map((row) => (
              <tr key={row.code}>
                <td className="px-4 py-2.5 font-mono font-semibold text-teal-800">{row.code}</td>
                <td className="px-4 py-2.5 font-medium text-stone-900">{row.name}</td>
                <td className="px-4 py-2.5 text-right font-mono">{formatMoney(row.debit_cents)}</td>
                <td className="px-4 py-2.5 text-right font-mono">
                  {formatMoney(row.credit_cents)}
                </td>
                <td
                  className={`px-4 py-2.5 text-right font-mono font-semibold ${
                    row.balance_cents < 0 ? "text-amber-700" : "text-stone-900"
                  }`}
                >
                  {formatMoney(row.balance_cents)}
                </td>
              </tr>
            ))
          )}
          {extraRows}
          <tr className="bg-stone-50 font-bold">
            <td colSpan={4} className="px-4 py-2.5">
              {totalLabel}
            </td>
            <td className="px-4 py-2.5 text-right font-mono">{formatMoney(totalCents)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

export function AccountingLedgerView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.ACCOUNTING_WRITE);

  const [activeTab, setActiveTab] = useState<AccountingTab>("trial_balance");
  const [filterBranchId, setFilterBranchId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [data, setData] = useState<TrialBalance | null>(null);
  const [statements, setStatements] = useState<FinancialStatements | null>(null);
  const [periodLocks, setPeriodLocks] = useState<AccountingPeriodLock[]>([]);
  const [lockMonth, setLockMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [lockBusy, setLockBusy] = useState(false);

  const [description, setDescription] = useState("Office Utilities Settlement");
  const [debitAccount, setDebitAccount] = useState("5200");
  const [creditAccount, setCreditAccount] = useState("1120");
  const [amountDollars, setAmountDollars] = useState("150");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const loadReports = useCallback(async () => {
    if (!token) return;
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
  }, [token, filterBranchId, dateFrom, dateTo]);

  const loadPeriodLocks = useCallback(async () => {
    if (!token) return;
    setPeriodLocks(await accountingApi.listPeriodLocks(token));
  }, [token]);

  useEffect(() => {
    loadReports().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [loadReports]);

  useEffect(() => {
    loadPeriodLocks().catch((e: unknown) =>
      setError(e instanceof Error ? e.message : "Failed to load period locks")
    );
  }, [loadPeriodLocks]);

  async function postManual(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setMsg("");
    const cents = Math.round(Number(amountDollars) * 100);
    try {
      await accountingApi.postManualJournal(token, {
        description,
        branch_id:
          filterBranchId || dashboard.actor.branch_scope_id || dashboard.branches[0]?.id || null,
        lines: [
          { account_code: debitAccount, debit_cents: cents, credit_cents: 0, memo: description },
          { account_code: creditAccount, debit_cents: 0, credit_cents: cents, memo: description },
        ],
      });
      setMsg("Balanced Double-Entry journal posted!");
      await loadReports();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to post journal");
    }
  }

  async function onLockPeriod(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !lockMonth) return;
    setLockBusy(true);
    setError("");
    setMsg("");
    try {
      const locked = await accountingApi.lockPeriod(token, lockMonth);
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

  const bs = statements?.balance_sheet;
  const liabilitiesAndEquityTotalCents = bs
    ? bs.total_liabilities_cents + bs.total_equity_plus_net_income_cents
    : 0;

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
            onChange={(e) => setFilterBranchId(e.target.value)}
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
            onChange={(e) => setDateFrom(e.target.value)}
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
            onChange={(e) => setDateTo(e.target.value)}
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
        <>
          <section className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
            <div className="border-b border-stone-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-stone-900">{t.accountingTrialBalance}</h2>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
                <tr>
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Account</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5 text-right">Debit</th>
                  <th className="px-4 py-2.5 text-right">Credit</th>
                  <th className="px-4 py-2.5 text-right">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.trial_balance.map((row) => (
                  <tr key={row.code}>
                    <td className="px-4 py-2.5 font-mono font-semibold text-teal-800">
                      {row.code}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-stone-900">{row.name}</td>
                    <td className="px-4 py-2.5 font-mono uppercase text-stone-500">
                      {row.account_type}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      {formatMoney(row.total_debit_cents)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      {formatMoney(row.total_credit_cents)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold">
                      {formatMoney(row.net_balance_cents)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-stone-50 font-bold">
                  <td colSpan={3} className="px-4 py-2.5">
                    TOTAL
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {formatMoney(data.total_debit_cents)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {formatMoney(data.total_credit_cents)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">$0.00</td>
                </tr>
              </tbody>
            </table>
          </section>

          {canWrite && (
            <form
              onSubmit={postManual}
              className="grid gap-3 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-5"
            >
              <h2 className="text-sm font-semibold text-stone-900 sm:col-span-5">
                {t.accountingPostManual}
              </h2>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs sm:col-span-2"
              />
              <select
                value={debitAccount}
                onChange={(e) => setDebitAccount(e.target.value)}
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
              >
                {data.trial_balance.map((a) => (
                  <option key={a.code} value={a.code}>
                    DR {a.code} {a.name}
                  </option>
                ))}
              </select>
              <select
                value={creditAccount}
                onChange={(e) => setCreditAccount(e.target.value)}
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
              >
                {data.trial_balance.map((a) => (
                  <option key={a.code} value={a.code}>
                    CR {a.code} {a.name}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  value={amountDollars}
                  onChange={(e) => setAmountDollars(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Post
                </button>
              </div>
            </form>
          )}

          <section className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-stone-900">
              {t.accountingRecentEntries}
            </h2>
            <div className="divide-y divide-stone-100 text-xs">
              {data.recent_entries.map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-center justify-between py-2.5">
                  <div>
                    <span className="font-mono font-semibold text-stone-900">
                      {entry.entry_number}
                    </span>{" "}
                    <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                      {entry.reference_type}
                    </span>{" "}
                    <span className="text-stone-700">{entry.description}</span>
                  </div>
                  <div className="font-mono text-stone-600">
                    DR {formatMoney(entry.total_debit_cents)} / CR{" "}
                    {formatMoney(entry.total_credit_cents)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {activeTab === "pnl" && statements && (
        <div className="space-y-6">
          <div
            data-testid="pnl-net-income-card"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-5"
          >
            <div>
              <p className="text-xs font-medium text-stone-500">{t.accountingNetIncome}</p>
              <p
                className={`mt-1 font-mono text-3xl font-bold ${
                  statements.profit_and_loss.net_income_cents >= 0
                    ? "text-emerald-700"
                    : "text-red-700"
                }`}
              >
                {formatMoney(statements.profit_and_loss.net_income_cents)}
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-xs">
              <div>
                <p className="text-stone-500">Total Revenue</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-stone-900">
                  {formatMoney(statements.profit_and_loss.total_revenue_cents)}
                </p>
              </div>
              <div>
                <p className="text-stone-500">Total Expenses</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-stone-900">
                  {formatMoney(statements.profit_and_loss.total_expense_cents)}
                </p>
              </div>
            </div>
          </div>

          <StatementAccountsTable
            title="Revenue Accounts (incl. Contra-Revenue 4900)"
            accounts={statements.profit_and_loss.revenue_accounts}
            totalLabel="TOTAL REVENUE"
            totalCents={statements.profit_and_loss.total_revenue_cents}
          />

          <StatementAccountsTable
            title="Expense Accounts (incl. Payroll 5300)"
            accounts={statements.profit_and_loss.expense_accounts}
            totalLabel="TOTAL EXPENSES"
            totalCents={statements.profit_and_loss.total_expense_cents}
          />
        </div>
      )}

      {activeTab === "balance_sheet" && bs && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div
              data-testid="bs-total-assets"
              className="rounded-xl border border-stone-200 bg-white p-4"
            >
              <p className="text-xs text-stone-500">{t.accountingTotalAssets}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-stone-900">
                {formatMoney(bs.total_assets_cents)}
              </p>
            </div>
            <div
              data-testid="bs-total-liabilities-equity"
              className="rounded-xl border border-stone-200 bg-white p-4"
            >
              <p className="text-xs text-stone-500">{t.accountingLiabilitiesEquity}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-teal-800">
                {formatMoney(liabilitiesAndEquityTotalCents)}
              </p>
            </div>
            <div className="flex items-center rounded-xl border border-stone-200 bg-white p-4">
              <span
                data-testid="bs-balanced-badge"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-xs font-semibold ${
                  bs.balanced ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-800"
                }`}
              >
                {bs.balanced ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                {bs.balanced
                  ? "Balanced: Assets == Liabilities + Equity + Net Income"
                  : t.accountingUnbalanced}
              </span>
            </div>
          </div>

          <StatementAccountsTable
            title="Assets"
            accounts={bs.asset_accounts}
            totalLabel={t.accountingTotalAssets}
            totalCents={bs.total_assets_cents}
          />

          <StatementAccountsTable
            title="Liabilities"
            accounts={bs.liability_accounts}
            totalLabel="TOTAL LIABILITIES"
            totalCents={bs.total_liabilities_cents}
          />

          <StatementAccountsTable
            title="Equity & Net Income"
            accounts={bs.equity_accounts}
            totalLabel={t.accountingLiabilitiesEquity}
            totalCents={liabilitiesAndEquityTotalCents}
            extraRows={
              <>
                <tr className="bg-teal-50/40">
                  <td className="px-4 py-2.5 font-mono font-semibold text-teal-800">NET</td>
                  <td className="px-4 py-2.5 font-medium text-stone-900">
                    {t.accountingNetIncome}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">—</td>
                  <td className="px-4 py-2.5 text-right font-mono">—</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-teal-800">
                    {formatMoney(bs.net_income_cents)}
                  </td>
                </tr>
                <tr className="bg-stone-50/60 font-semibold">
                  <td colSpan={4} className="px-4 py-2.5">
                    Equity + {t.accountingNetIncome}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {formatMoney(bs.total_equity_plus_net_income_cents)}
                  </td>
                </tr>
              </>
            }
          />
        </div>
      )}

      {activeTab === "period_locks" && (
        <div className="space-y-6">
          {canWrite && (
            <form
              onSubmit={onLockPeriod}
              className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-5"
            >
              <div>
                <label
                  htmlFor="period-lock-month"
                  className="mb-1 block text-[11px] font-medium text-stone-600"
                >
                  Period Month (YYYY-MM)
                </label>
                <input
                  id="period-lock-month"
                  type="month"
                  value={lockMonth}
                  onChange={(e) => setLockMonth(e.target.value)}
                  required
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-mono text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={lockBusy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                {t.accountingLockPeriodBtn}
              </button>
            </form>
          )}

          <section className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-stone-900">
              {t.accountingTabPeriodLocks}
            </h2>
            {periodLocks.length === 0 ? (
              <p className="text-xs text-stone-500">No accounting periods are currently locked.</p>
            ) : (
              <div className="divide-y divide-stone-100 text-xs">
                {periodLocks.map((lock) => (
                  <div
                    key={lock.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-stone-900">
                        {lock.period_month}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-900">
                        <Lock className="h-3 w-3" />
                        {t.accountingPeriodLockedBadge}
                      </span>
                      <span className="text-stone-500">
                        {lock.locked_by_email} · {lock.locked_at.slice(0, 10)}
                      </span>
                    </div>
                    {canWrite && (
                      <button
                        type="button"
                        data-testid={`unlock-period-${lock.period_month}`}
                        disabled={lockBusy}
                        onClick={() => onUnlockPeriod(lock.period_month)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        {t.accountingUnlockBtn}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
