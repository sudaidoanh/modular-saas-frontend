import { useState } from "react";
import { Activity, Database, Info, Layers, Play } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  OutboxQueueMetrics,
  PlatformMigrationsStatus,
  PlatformOverview,
} from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";

interface PlatformOpsPanelProps {
  overview: PlatformOverview;
  migrations: PlatformMigrationsStatus | null;
  outboxQueues?: OutboxQueueMetrics | null;
  busy: boolean;
  onRunPendingMigrations: () => Promise<void>;
}

export function PlatformOpsPanel({
  overview,
  migrations,
  outboxQueues = null,
  busy,
  onRunPendingMigrations,
}: PlatformOpsPanelProps) {
  const { t } = useLocale();
  const [migrationsConfirmOpen, setMigrationsConfirmOpen] = useState(false);

  async function confirmRunMigrations() {
    await onRunPendingMigrations();
    setMigrationsConfirmOpen(false);
  }

  return (
    <>
      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-stone-900">{t.platformInvoicesTitle}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 text-stone-500">
              <tr>
                <th className="py-2 pr-4">{t.invoiceColNumber}</th>
                <th className="py-2 pr-4">{t.invoiceColCompany}</th>
                <th className="py-2 pr-4">{t.invoiceColMonthDue}</th>
                <th className="py-2 pr-4">{t.invoiceColNetSales}</th>
                <th className="py-2 pr-4">{t.invoiceColCommissionDue}</th>
                <th className="py-2">{t.invoiceColStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {overview.revenue.invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-2.5 pr-4 font-mono font-semibold">{inv.invoice_number}</td>
                  <td className="py-2.5 pr-4">{inv.company_name || inv.company_slug}</td>
                  <td className="py-2.5 pr-4 font-mono">
                    {inv.billing_month} ({t.invoiceDueLabel} {inv.due_date})
                  </td>
                  <td className="py-2.5 pr-4">{formatMoney(inv.net_sales_cents)}</td>
                  <td className="py-2.5 pr-4 font-semibold text-teal-800">
                    {formatMoney(inv.commission_due_cents)}
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                        inv.status === "paid"
                          ? "bg-emerald-50 text-emerald-800"
                          : inv.status === "overdue"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {outboxQueues && (
        <section
          data-testid="platform-outbox-queues-card"
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                <Layers className="h-4 w-4 text-teal-700" />
                {t.platformOutboxQueuesTitle}
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">{t.platformOutboxQueuesSubtitle}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                outboxQueues.running && outboxQueues.auto_dispatch_enabled
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              {outboxQueues.auto_dispatch_enabled
                ? t.outboxQueueAutoDispatchOn
                : t.outboxQueueAutoDispatchOff}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
              <p className="text-[11px] text-stone-500">{t.outboxQueueActiveQueues}</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-stone-900">
                {outboxQueues.active_queues} / {outboxQueues.max_queues}
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
              <p className="text-[11px] text-stone-500">{t.outboxQueueDepth}</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-amber-700">
                {outboxQueues.total_depth}
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
              <p className="text-[11px] text-stone-500">{t.outboxQueueRelayed}</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700">
                {outboxQueues.total_relayed}
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
              <p className="text-[11px] text-stone-500">{t.outboxQueueScaling}</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-teal-800">
                +{outboxQueues.scale_up_count} / -{outboxQueues.scale_down_count}
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
              <p className="text-[11px] text-stone-500">{t.outboxQueueAvgLatency}</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-stone-900">
                {outboxQueues.avg_latency_ms.toFixed(1)} ms
              </p>
            </div>
            {outboxQueues.connections && (
              <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
                <p className="text-[11px] text-stone-500">{t.outboxQueueWsConnections}</p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-stone-800">
                  {t.outboxQueuePlatformWsLabel}: {outboxQueues.connections.platform_connections} ·{" "}
                  {t.outboxQueueTenantWsLabel}: {outboxQueues.connections.tenant_connections}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {migrations && (
        <section
          data-testid="platform-migrations-card"
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                <Database className="h-4 w-4 text-teal-700" />
                {t.platformMigrationsTitle}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-stone-600">
                <span className="rounded bg-stone-100 px-2 py-0.5">
                  {t.migrationsControlLabel}:{" "}
                  <strong className="text-stone-900">{migrations.latest_control_version}</strong> (
                  {migrations.total_control_migrations})
                </span>
                <span className="rounded bg-teal-50 px-2 py-0.5 text-teal-900">
                  {t.migrationsCompanySchemasLabel}:{" "}
                  <strong>{migrations.latest_company_version}</strong> (
                  {migrations.total_company_migrations})
                </span>
                <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-800">
                  db_owner:{" "}
                  <strong>{migrations.tenant_migrations_managed_by ?? "msb_owner"}</strong>
                </span>
              </div>
              <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-[11px] text-stone-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                <span>{t.platformMigrationsOwnerNote}</span>
              </p>
            </div>
            <button
              type="button"
              data-testid="platform-run-migrations-btn"
              disabled={busy}
              onClick={() => setMigrationsConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {t.platformRunMigrationsBtn}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="py-2 pr-4">{t.migrationsColSchema}</th>
                  <th className="py-2 pr-4">{t.migrationsColApplied}</th>
                  <th className="py-2 pr-4">{t.migrationsColLatestVersion}</th>
                  <th className="py-2 pr-4">{t.migrationsColExecutedBy}</th>
                  <th className="py-2 pr-4">{t.migrationsColStatus}</th>
                  <th className="py-2">{t.migrationsColLastApplied}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {migrations.schemas.map((s) => (
                  <tr key={s.target_schema}>
                    <td className="py-2.5 pr-4">
                      <span className="font-mono font-semibold text-stone-900">
                        {s.target_schema}
                      </span>
                      {s.company_slug && (
                        <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                          {s.company_slug}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {s.applied_count} / {s.expected_count}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-stone-700">
                      {s.latest_version ?? "—"}
                    </td>
                    <td className="py-2.5 pr-4">
                      {s.executed_by_role ? (
                        <span
                          data-testid={`migration-role-${s.target_schema}`}
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium ${
                            s.executed_by_role === "msb_owner"
                              ? "bg-teal-50 text-teal-800"
                              : "bg-stone-100 text-stone-700"
                          }`}
                        >
                          {s.executed_by_role}
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] text-stone-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        data-testid={`migration-status-${s.target_schema}`}
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                          s.up_to_date
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {s.up_to_date ? t.migrationsUpToDate : t.migrationsPending}
                      </span>
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-stone-500">
                      {s.last_applied_at ? s.last_applied_at.replace("T", " ").slice(0, 19) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ConfirmDangerModal
        open={migrationsConfirmOpen}
        variant="warning"
        title={t.dangerMigrationsTitle}
        description={t.dangerMigrationsDesc}
        confirmLabel={t.platformRunMigrationsBtn}
        loading={busy}
        onConfirm={confirmRunMigrations}
        onCancel={() => setMigrationsConfirmOpen(false)}
      />
    </>
  );
}
