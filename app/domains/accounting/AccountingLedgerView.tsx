import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { AlertTriangle, CheckCircle2, Plus } from "lucide-react";
import { accountingApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TrialBalance } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function AccountingLedgerView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.ACCOUNTING_WRITE);

  const [data, setData] = useState<TrialBalance | null>(null);
  const [description, setDescription] = useState("Office Utilities Settlement");
  const [debitAccount, setDebitAccount] = useState("5200");
  const [creditAccount, setCreditAccount] = useState("1120");
  const [amountDollars, setAmountDollars] = useState("150");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setData(await accountingApi.trialBalance(token));
  }, [token]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function postManual(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setMsg("");
    const cents = Math.round(Number(amountDollars) * 100);
    try {
      await accountingApi.postManualJournal(token, {
        description,
        branch_id: dashboard.branches[0]?.id || null,
        lines: [
          { account_code: debitAccount, debit_cents: cents, credit_cents: 0, memo: description },
          { account_code: creditAccount, debit_cents: 0, credit_cents: cents, memo: description },
        ],
      });
      setMsg("Balanced Double-Entry journal posted!");
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to post journal");
    }
  }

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

      {data && (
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
    </div>
  );
}
