import { Activity, Layers, Zap } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { OutboxQueueMetrics } from "~/core/schemas";

export interface OutboxQueueTelemetryCardProps {
  metrics: OutboxQueueMetrics | null;
  dispatchBusy: boolean;
  onDispatchQueue: () => void;
}

function formatTs(iso: string): string {
  return iso.replace("T", " ").slice(0, 19);
}

export function OutboxQueueTelemetryCard({
  metrics,
  dispatchBusy,
  onDispatchQueue,
}: OutboxQueueTelemetryCardProps) {
  const { t } = useLocale();
  if (!metrics) return null;

  return (
    <section
      data-testid="outbox-queue-telemetry"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <Layers className="h-4 w-4 text-teal-700" />
            {t.outboxQueueTitle}
          </h2>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
              metrics.auto_dispatch_enabled && metrics.running
                ? "bg-emerald-50 text-emerald-800"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            <Activity className="h-3 w-3" />
            {metrics.auto_dispatch_enabled
              ? t.outboxQueueAutoDispatchOn
              : t.outboxQueueAutoDispatchOff}
          </span>
        </div>

        <button
          type="button"
          data-testid="outbox-dispatch-btn"
          disabled={dispatchBusy}
          onClick={onDispatchQueue}
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
        >
          <Zap className="h-3.5 w-3.5" />
          {t.outboxQueueDispatchBtn}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
          <p className="text-[11px] text-stone-500">{t.outboxQueueActiveQueues}</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-stone-900">
            {metrics.active_queues} / {metrics.max_queues}
          </p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
          <p className="text-[11px] text-stone-500">{t.outboxQueueDepth}</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-amber-700">{metrics.total_depth}</p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
          <p className="text-[11px] text-stone-500">{t.outboxQueueRelayed}</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700">
            {metrics.total_relayed}
          </p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
          <p className="text-[11px] text-stone-500">{t.outboxQueueScaling}</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-teal-800">
            +{metrics.scale_up_count} / -{metrics.scale_down_count}
          </p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
          <p className="text-[11px] text-stone-500">{t.outboxQueueAvgLatency}</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-stone-900">
            {metrics.avg_latency_ms.toFixed(1)} ms
          </p>
        </div>
      </div>

      {metrics.queues.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-stone-500">{t.outboxQueuePartitionsHeading}</p>
          <div className="flex flex-wrap gap-2">
            {metrics.queues.map((q) => (
              <div
                key={q.queue_id}
                data-testid={`outbox-partition-${q.queue_id}`}
                className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-mono text-[11px]"
              >
                <span
                  className={`h-2 w-2 rounded-full ${q.busy ? "bg-emerald-500" : "bg-stone-300"}`}
                />
                <span className="font-semibold text-stone-900">{q.queue_id}</span>
                <span className="text-stone-500">
                  {t.outboxQueuePartitionDepth}:{" "}
                  <strong className="text-stone-800">{q.depth}</strong>
                </span>
                <span className="text-stone-500">
                  {t.outboxQueuePartitionProcessed}:{" "}
                  <strong className="text-stone-800">{q.processed}</strong>
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] ${
                    q.busy ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {q.busy ? t.outboxQueuePartitionBusy : t.outboxQueuePartitionIdle}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {metrics.recent_scale_events.length > 0 && (
        <div className="space-y-1.5 border-t border-stone-100 pt-3">
          <p className="text-[11px] font-medium text-stone-500">
            {t.outboxQueueScaleEventsHeading}
          </p>
          <ul className="space-y-1 text-xs">
            {metrics.recent_scale_events.slice(0, 5).map((ev, idx) => (
              <li
                key={`${ev.timestamp}-${ev.action}-${idx}`}
                data-testid={`outbox-scale-event-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-stone-50 px-2.5 py-1.5 font-mono text-[11px]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      ev.action === "scale_up"
                        ? "bg-teal-50 text-teal-800"
                        : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {ev.action === "scale_up"
                      ? t.outboxQueueScaleUpLabel
                      : ev.action === "scale_down"
                        ? t.outboxQueueScaleDownLabel
                        : ev.action}
                  </span>
                  <span className="text-stone-800">queues={ev.active_queues}</span>
                  <span className="text-stone-600">{ev.reason}</span>
                  <span className="text-stone-500">
                    depth={ev.depth} ({ev.avg_latency_ms.toFixed(1)} ms)
                  </span>
                </div>
                <span className="text-[10px] text-stone-400">{formatTs(ev.timestamp)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
