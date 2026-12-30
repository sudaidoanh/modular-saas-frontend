import { Send } from "lucide-react";
import { OUTBOX_STATUSES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { OutboxEvent } from "~/core/schemas";

function formatTimestamp(iso: string): string {
  return iso.replace("T", " ").slice(0, 19);
}

function outboxStatusBadgeClass(status: string): string {
  if (status === "sent") return "bg-emerald-50 text-emerald-800";
  if (status === "pending") return "bg-amber-50 text-amber-800";
  if (status === "dead_lettered") return "bg-red-50 text-red-700";
  return "bg-stone-100 text-stone-700";
}

interface OutboxEventsPanelProps {
  outboxEvents: OutboxEvent[];
  outboxTotal: number;
  outboxPage: number;
  outboxTotalPages: number;
  outboxStatusFilter: string;
  relayBusy: boolean;
  onStatusFilterChange: (value: string) => void;
  onRelayOutbox: () => void;
  onPageChange: (nextPage: number) => void;
}

export function OutboxEventsPanel({
  outboxEvents,
  outboxTotal,
  outboxPage,
  outboxTotalPages,
  outboxStatusFilter,
  relayBusy,
  onStatusFilterChange,
  onRelayOutbox,
  onPageChange,
}: OutboxEventsPanelProps) {
  const { t } = useLocale();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          data-testid="outbox-status-filter"
          aria-label={t.allStatuses}
          value={outboxStatusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800"
        >
          <option value="">{t.allStatuses}</option>
          {OUTBOX_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="button"
          data-testid="outbox-relay-btn"
          disabled={relayBusy}
          onClick={onRelayOutbox}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {t.auditRelayBtn}
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3 font-medium">{t.outboxColCreated}</th>
              <th className="px-4 py-3 font-medium">{t.outboxColEventType}</th>
              <th className="px-4 py-3 font-medium">{t.outboxColAggregate}</th>
              <th className="px-4 py-3 font-medium">{t.outboxColStatus}</th>
              <th className="px-4 py-3 font-medium">{t.outboxColAttempts}</th>
              <th className="px-4 py-3 font-medium">{t.outboxColLastError}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {outboxEvents.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                  {t.auditNoOutbox}
                </td>
              </tr>
            ) : (
              outboxEvents.map((ev) => (
                <tr key={ev.id}>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-stone-600">
                    {formatTimestamp(ev.created_at)}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-stone-900">
                    {ev.event_type}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    <div className="font-medium text-stone-800">{ev.aggregate_type}</div>
                    <div className="text-stone-500">{ev.aggregate_id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      data-testid={`outbox-status-${ev.id}`}
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${outboxStatusBadgeClass(
                        ev.status
                      )}`}
                    >
                      {ev.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-stone-700">
                    {ev.attempts} / {ev.max_attempts}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-red-700">
                    {ev.last_error || "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-600">
          <span data-testid="outbox-pagination-summary" className="font-mono text-[11px]">
            {t.paginationTotal}: {outboxTotal} · {outboxPage} / {outboxTotalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="outbox-pagination-prev"
              disabled={outboxPage <= 1}
              onClick={() => onPageChange(Math.max(1, outboxPage - 1))}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
            >
              {t.paginationPrev}
            </button>
            <button
              type="button"
              data-testid="outbox-pagination-next"
              disabled={outboxPage >= outboxTotalPages}
              onClick={() => onPageChange(Math.min(outboxTotalPages, outboxPage + 1))}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
            >
              {t.paginationNext}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
