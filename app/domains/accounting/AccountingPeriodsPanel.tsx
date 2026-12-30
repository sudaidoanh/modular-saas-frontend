import React, { useState } from "react";
import { Badge, Button, Divider, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { MonthPickerInput } from "@mantine/dates";
import { Calendar, Lock, Unlock } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { AccountingPeriodLock } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";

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
  const { t, locale } = useLocale();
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
    <Stack gap="lg">
      {canWrite && (
        <Paper withBorder p="md" component="form" onSubmit={handleLockSubmit}>
          <Group align="flex-end" wrap="wrap" gap="sm">
            <MonthPickerInput
              id="period-lock-month"
              label={t.fieldPeriodMonth}
              valueFormat="YYYY-MM"
              placeholder="YYYY-MM"
              size="xs"
              miw={180}
              leftSection={<Calendar className="h-3.5 w-3.5" aria-hidden="true" />}
              value={lockMonth ? `${lockMonth}-01` : null}
              onChange={(val) => onLockMonthChange(val ? val.slice(0, 7) : "")}
            />
            <Button
              type="submit"
              size="xs"
              disabled={lockBusy || !lockMonth}
              leftSection={<Lock className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.accountingLockPeriodBtn}
            </Button>
          </Group>
        </Paper>
      )}

      <Paper withBorder p="md">
        <Stack gap="sm">
          <Title order={2} size="h5">
            {t.accountingTabPeriodLocks}
          </Title>
          {periodLocks.length === 0 ? (
            <Text size="xs" c="dimmed">
              {t.accountingNoLockedPeriods}
            </Text>
          ) : (
            <Stack gap={0}>
              {periodLocks.map((lock, idx) => (
                <React.Fragment key={lock.id}>
                  {idx > 0 && <Divider />}
                  <Group justify="space-between" wrap="wrap" gap="sm" py="sm">
                    <Group gap="xs" wrap="wrap">
                      <Text ff="monospace" size="sm" fw={700}>
                        {lock.period_month}
                      </Text>
                      <Badge
                        variant="light"
                        color="yellow"
                        size="xs"
                        leftSection={<Lock className="h-3 w-3" aria-hidden="true" />}
                      >
                        {t.accountingPeriodLockedBadge}
                      </Badge>
                      <Text size="xs" c="dimmed">
                        {lock.locked_by_email} ·{" "}
                        {formatLocalizedDateTime(lock.locked_at, locale, false)}
                      </Text>
                    </Group>
                    {canWrite && (
                      <Button
                        type="button"
                        variant="default"
                        size="xs"
                        data-testid={`unlock-period-${lock.period_month}`}
                        disabled={lockBusy}
                        leftSection={<Unlock className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => setPendingUnlockMonth(lock.period_month)}
                      >
                        {t.accountingUnlockBtn}
                      </Button>
                    )}
                  </Group>
                </React.Fragment>
              ))}
            </Stack>
          )}
        </Stack>
      </Paper>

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
    </Stack>
  );
}
