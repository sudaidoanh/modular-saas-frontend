import React, { useState } from "react";
import { Lock, Unlock } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { AccountingPeriodLock } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";

interface AccountingPeriodsPanelProps {
  canWrite: boolean;
  periodLocks: AccountingPeriodLock[];
  lockMonth: string;
  lockBusy: boolean;
  onLockMonthChange: (value: string) => void;
  onLockPeriod: (periodMonth: string) => Promise<void>;
  onUnlockPeriod: (periodMonth: string) => Promise<void>;
}

export function AccountingPeriodsPanel({
  canWrite,
  periodLocks,
  lockMonth,
  lockBusy,
  onLockMonthChange,
  onLockPeriod,
  onUnlockPeriod,
}: AccountingPeriodsPanelProps) {
  const { t } = useLocale();
  const [pendingLockMonth, setPendingLockMonth] = useState<string | null>(null);
  const [pendingUnlockMonth, setPendingUnlockMonth] = useState<string | null>(null);

  function handleLockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!lockMonth) return;
    setPendingLockMonth(lockMonth);
  }

  async function confirmLock() {
    if (!pendingLockMonth) return;
    const target = pendingLockMonth;
    await onLockPeriod(target);
    setPendingLockMonth(null);
  }

  async function confirmUnlock() {
    if (!pendingUnlockMonth) return;
    const target = pendingUnlockMonth;
    await onUnlockPeriod(target);
    setPendingUnlockMonth(null);
  }

  return (
    <div className="space-y-6">
      {canWrite && (
        <form
          onSubmit={handleLockSubmit}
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
              onChange={(e) => onLockMonthChange(e.target.value)}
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
        <h2 className="mb-3 text-sm font-semibold text-stone-900">{t.accountingTabPeriodLocks}</h2>
        {periodLocks.length === 0 ? (
          <p className="text-xs text-stone-500">No accounting periods are currently locked.</p>
        ) : (
          <div className="divide-y divide-stone-100 text-xs">
            {periodLocks.map((lock) => (
              <div key={lock.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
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
                    onClick={() => setPendingUnlockMonth(lock.period_month)}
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

      <ConfirmDangerModal
        open={pendingLockMonth !== null}
        variant="warning"
        title={t.dangerLockPeriodTitle}
        description={pendingLockMonth ? `${pendingLockMonth} — ${t.dangerLockPeriodDesc}` : ""}
        confirmLabel={t.accountingLockPeriodBtn}
        loading={lockBusy}
        onConfirm={confirmLock}
        onCancel={() => setPendingLockMonth(null)}
      />

      <ConfirmDangerModal
        open={pendingUnlockMonth !== null}
        variant="danger"
        title={t.dangerUnlockPeriodTitle}
        description={
          pendingUnlockMonth ? `${pendingUnlockMonth} — ${t.dangerUnlockPeriodDesc}` : ""
        }
        confirmLabel={t.accountingUnlockBtn}
        loading={lockBusy}
        onConfirm={confirmUnlock}
        onCancel={() => setPendingUnlockMonth(null)}
      />
    </div>
  );
}
