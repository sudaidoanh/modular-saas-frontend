import { useCallback, useEffect, useRef, useState } from "react";
import { Kanban, RefreshCw, Search } from "lucide-react";
import { isConflictError, platformSupportApi } from "~/core/api/domainApis";
import {
  TICKET_PRIORITIES,
  TICKET_PRIORITY_BADGE,
  TICKET_PRIORITY_LABEL_KEY,
  TICKET_STATUS_LABEL_KEY,
  TICKET_STATUSES,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  NotificationEvent,
  PlatformKanbanResponse,
  SupportTicket,
  SupportTicketDetail,
} from "~/core/schemas";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import { PlatformTicketDetailPanel } from "./PlatformTicketDetailPanel";

interface PlatformKanbanPanelProps {
  token: string;
  lastNotification?: NotificationEvent | null;
}

export function PlatformKanbanPanel({ token, lastNotification }: PlatformKanbanPanelProps) {
  const { t } = useLocale();
  const [board, setBoard] = useState<PlatformKanbanResponse | null>(null);
  const [priorityFilter, setPriorityFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDetail, setSelectedDetail] = useState<SupportTicketDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [staleConflict, setStaleConflict] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const lastProcessedNotifIdRef = useRef<string | null>(null);
  const selectedTicketIdRef = useRef<string | null>(null);

  const labelStatus = (s: string) => {
    const key = TICKET_STATUS_LABEL_KEY[s as keyof typeof TICKET_STATUS_LABEL_KEY];
    return key ? t[key] : s;
  };
  const labelPriority = (p: string) => {
    const key = TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY];
    return key ? t[key] : p;
  };

  const loadBoard = useCallback(async () => {
    setError("");
    try {
      const data = await platformSupportApi.getKanban(token, {
        priority: priorityFilter || undefined,
        q: searchQuery.trim() || undefined,
      });
      setBoard(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load Kanban board");
    }
  }, [token, priorityFilter, searchQuery]);

  const reloadDetail = useCallback(
    async (ticketId: string) => {
      try {
        setSelectedDetail(await platformSupportApi.getTicketDetail(token, ticketId));
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load ticket detail");
      }
    },
    [token]
  );

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    selectedTicketIdRef.current = selectedDetail?.ticket.id ?? null;
  }, [selectedDetail?.ticket.id]);

  useEffect(() => {
    if (!lastNotification || lastNotification.id === lastProcessedNotifIdRef.current) return;
    lastProcessedNotifIdRef.current = lastNotification.id;
    if (lastNotification.event_type?.startsWith("support.")) {
      void loadBoard();
      if (selectedTicketIdRef.current) void reloadDetail(selectedTicketIdRef.current);
    }
  }, [lastNotification, loadBoard, reloadDetail]);

  async function handleQuickMove(ticket: SupportTicket, nextStatus: string) {
    if (nextStatus === ticket.status) return;
    setBusy(true);
    setError("");
    setMsg("");
    setStaleConflict(false);
    try {
      await platformSupportApi.updateTicket(token, ticket.id, {
        status: nextStatus,
        version_lock: ticket.version_lock,
      });
      setMsg(`${ticket.ticket_number}: ${t.kanbanTicketUpdatedSuccess}`);
      await loadBoard();
      if (selectedDetail?.ticket.id === ticket.id) await reloadDetail(ticket.id);
    } catch (err: unknown) {
      if (isConflictError(err)) setStaleConflict(true);
      else setError(err instanceof Error ? err.message : "Failed to move ticket");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveDetail(payload: {
    status: string;
    priority: string;
    assignee_user_id: string | null;
    resolution_summary: string;
    version_lock: number;
  }) {
    if (!selectedDetail) return;
    setBusy(true);
    setError("");
    setMsg("");
    setStaleConflict(false);
    try {
      await platformSupportApi.updateTicket(token, selectedDetail.ticket.id, payload);
      setMsg(`${selectedDetail.ticket.ticket_number}: ${t.kanbanTicketUpdatedSuccess}`);
      await Promise.all([loadBoard(), reloadDetail(selectedDetail.ticket.id)]);
    } catch (err: unknown) {
      if (isConflictError(err)) setStaleConflict(true);
      else setError(err instanceof Error ? err.message : "Failed to update ticket");
    } finally {
      setBusy(false);
    }
  }

  async function handleReplyDetail(body: string) {
    if (!selectedDetail) return;
    setBusy(true);
    setError("");
    try {
      await platformSupportApi.replyTicket(token, selectedDetail.ticket.id, body);
      await reloadDetail(selectedDetail.ticket.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send reply");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-testid="platform-kanban-panel" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4">
        <div className="flex items-start gap-2.5">
          <Kanban className="mt-0.5 h-5 w-5 text-teal-700" />
          <div>
            <h2 className="text-sm font-bold text-stone-900">{t.kanbanTitle}</h2>
            <p className="text-xs text-stone-500">{t.kanbanSubtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.kanbanSearchPlaceholder}
              data-testid="kanban-search-input"
              className="rounded-lg border border-stone-300 py-1.5 pl-8 pr-3 text-xs"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            data-testid="kanban-priority-filter"
            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">{t.kanbanAllPriorities}</option>
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {labelPriority(p)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void loadBoard()}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {t.refresh}
          </button>
        </div>
      </div>

      {staleConflict && !selectedDetail && (
        <StaleVersionBanner
          onReload={async () => {
            setStaleConflict(false);
            await loadBoard();
          }}
          reloading={busy}
        />
      )}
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

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {TICKET_STATUSES.map((status) => {
          const laneTickets = board?.columns[status] ?? [];
          const count = board?.column_counts[status] ?? laneTickets.length;
          return (
            <div
              key={status}
              data-testid={`kanban-lane-${status}`}
              className="flex flex-col rounded-xl border border-stone-200 bg-stone-100/70 p-3"
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  {labelStatus(status)}
                </h3>
                <span
                  data-testid={`kanban-count-${status}`}
                  className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-stone-800 ring-1 ring-stone-200"
                >
                  {count}
                </span>
              </div>
              <div className="space-y-2">
                {laneTickets.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-stone-300 bg-white/50 p-3 text-center text-[11px] text-stone-400">
                    {t.kanbanEmptyLane}
                  </p>
                ) : (
                  laneTickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      data-testid={`kanban-ticket-${ticket.id}`}
                      className="space-y-2 rounded-lg border border-stone-200 bg-white p-3 shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() => void reloadDetail(ticket.id)}
                        data-testid={`kanban-open-${ticket.id}`}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-teal-800">
                            {ticket.ticket_number}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              TICKET_PRIORITY_BADGE[ticket.priority] ??
                              "bg-stone-100 text-stone-700"
                            }`}
                          >
                            {labelPriority(ticket.priority)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-stone-900 hover:underline">
                          {ticket.subject}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-stone-500">
                          {ticket.company_name} · {ticket.assignee_name || t.supportUnassigned} · v
                          {ticket.version_lock}
                        </p>
                      </button>
                      <div className="flex items-center justify-between gap-2 border-t border-stone-100 pt-2">
                        <span className="text-[10px] text-stone-500">{t.kanbanMoveToLabel}:</span>
                        <select
                          aria-label={`${t.kanbanMoveToLabel} ${ticket.ticket_number}`}
                          value={ticket.status}
                          disabled={busy}
                          onChange={(e) => void handleQuickMove(ticket, e.target.value)}
                          data-testid={`kanban-move-${ticket.id}`}
                          className="rounded border border-stone-300 bg-stone-50 px-1.5 py-0.5 text-[11px]"
                        >
                          {TICKET_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {labelStatus(s)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedDetail && (
        <PlatformTicketDetailPanel
          detail={selectedDetail}
          assignees={board?.assignees ?? []}
          busy={busy}
          staleConflict={staleConflict}
          onClose={() => {
            setSelectedDetail(null);
            setStaleConflict(false);
          }}
          onReload={async () => {
            setStaleConflict(false);
            await Promise.all([loadBoard(), reloadDetail(selectedDetail.ticket.id)]);
          }}
          onSave={handleSaveDetail}
          onReply={handleReplyDetail}
        />
      )}
    </div>
  );
}
