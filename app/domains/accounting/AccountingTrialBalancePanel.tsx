import React from "react";
import { Plus } from "lucide-react";
import { PAGINATION_LIMITS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { JournalEntry, TrialBalance } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";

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

  return (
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
                <td className="px-4 py-2.5 font-mono font-semibold text-teal-800">{row.code}</td>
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
          onSubmit={onPostManual}
          className="grid gap-3 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-5"
        >
          <h2 className="text-sm font-semibold text-stone-900 sm:col-span-5">
            {t.accountingPostManual}
          </h2>
          <input
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            required
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs sm:col-span-2"
          />
          <select
            value={debitAccount}
            onChange={(e) => onDebitAccountChange(e.target.value)}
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
            onChange={(e) => onCreditAccountChange(e.target.value)}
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
              onChange={(e) => onAmountDollarsChange(e.target.value)}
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

      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-900">
          {t.accountingRecentEntries} ({journalsTotal})
        </h2>
        <div className="divide-y divide-stone-100 text-xs">
          {journals.length === 0 ? (
            <p className="py-4 text-center text-stone-500">—</p>
          ) : (
            journals.map((entry) => (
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
            ))
          )}
        </div>

        <PaginationBar
          page={journalsPage}
          pageSize={journalsPageSize}
          total={journalsTotal}
          maxPage={PAGINATION_LIMITS.MAX_PAGE}
          pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
          onPageChange={onJournalsPageChange}
          onPageSizeChange={onJournalsPageSizeChange}
        />
      </section>
    </>
  );
}
