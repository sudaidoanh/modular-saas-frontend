import React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { FinancialStatements, StatementAccountLine } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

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

interface AccountingStatementsPanelProps {
  mode: "pnl" | "balance_sheet";
  statements: FinancialStatements;
}

export function AccountingStatementsPanel({ mode, statements }: AccountingStatementsPanelProps) {
  const { t } = useLocale();

  if (mode === "pnl") {
    return (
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
    );
  }

  const bs = statements.balance_sheet;
  const liabilitiesAndEquityTotalCents =
    bs.total_liabilities_cents + bs.total_equity_plus_net_income_cents;

  return (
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
              <td className="px-4 py-2.5 font-medium text-stone-900">{t.accountingNetIncome}</td>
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
  );
}
