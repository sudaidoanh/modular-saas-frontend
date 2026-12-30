import React, { useEffect, useRef, useState } from "react";
import { Save, Send, X } from "lucide-react";
import {
  TICKET_CATEGORY_LABEL_KEY,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_LABEL_KEY,
  TICKET_STATUS_LABEL_KEY,
  TICKET_STATUSES,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { ChatContact, SupportTicketDetail } from "~/core/schemas";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";

interface PlatformTicketDetailPanelProps {
  detail: SupportTicketDetail;
  assignees: ChatContact[];
  busy: boolean;
  staleConflict: boolean;
  onClose: () => void;
  onReload: () => Promise<void>;
  onSave: (payload: {
    status: string;
    priority: string;
    assignee_user_id: string | null;
    resolution_summary: string;
    version_lock: number;
  }) => Promise<void>;
  onReply: (body: string) => Promise<void>;
}

export function PlatformTicketDetailPanel({
  detail,
  assignees,
  busy,
  staleConflict,
  onClose,
  onReload,
  onSave,
  onReply,
}: PlatformTicketDetailPanelProps) {
  const { t } = useLocale();
  const { ticket, messages } = detail;

  const [status, setStatus] = useState(ticket.status);
  const [priority, setPriority] = useState(ticket.priority);
  const [assigneeId, setAssigneeId] = useState<string>(ticket.assignee_user_id ?? "");
  const [resolution, setResolution] = useState(ticket.resolution_summary ?? "");
  const [replyBody, setReplyBody] = useState("");
  const syncedKeyRef = useRef(`${ticket.id}:${ticket.version_lock}`);

  const labelStatus = (s: string) => {
    const key = TICKET_STATUS_LABEL_KEY[s as keyof typeof TICKET_STATUS_LABEL_KEY];
    return key ? t[key] : s;
  };
  const labelPriority = (p: string) => {
    const key = TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY];
    return key ? t[key] : p;
  };
  const labelCategory = (c: string) => {
    const key = TICKET_CATEGORY_LABEL_KEY[c as keyof typeof TICKET_CATEGORY_LABEL_KEY];
    return key ? t[key] : c;
  };

  useEffect(() => {
    const nextKey = `${ticket.id}:${ticket.version_lock}`;
    if (nextKey === syncedKeyRef.current) return;
    syncedKeyRef.current = nextKey;
    setStatus(ticket.status);
    setPriority(ticket.priority);
    setAssigneeId(ticket.assignee_user_id ?? "");
    setResolution(ticket.resolution_summary ?? "");
  }, [ticket]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await onSave({
      status,
      priority,
      assignee_user_id: assigneeId || null,
      resolution_summary: resolution.trim(),
      version_lock: ticket.version_lock,
    });
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    const clean = replyBody.trim();
    if (!clean) return;
    await onReply(clean);
    setReplyBody("");
  }

  return (
    <section
      data-testid="platform-ticket-detail-panel"
      className="space-y-4 rounded-xl border border-stone-300 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-200 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-teal-800">
              {ticket.ticket_number}
            </span>
            <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] text-stone-700">
              {ticket.company_name} ({ticket.company_slug})
            </span>
            <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] text-stone-600">
              mod={ticket.module_code} · v{ticket.version_lock}
            </span>
          </div>
          <h3 className="mt-1 text-base font-bold text-stone-900">{ticket.subject}</h3>
          <p className="text-xs text-stone-500">
            {ticket.created_by_email} · {labelCategory(ticket.category)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          data-testid="platform-ticket-detail-close"
          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
        >
          <X className="h-3.5 w-3.5" />
          {t.kanbanCloseDetailBtn}
        </button>
      </div>

      {staleConflict && <StaleVersionBanner onReload={onReload} reloading={busy} />}

      {ticket.description && (
        <div className="rounded-lg bg-stone-50 p-3 text-xs text-stone-700">
          {ticket.description}
        </div>
      )}

      <form
        onSubmit={handleSave}
        data-testid="platform-ticket-edit-form"
        className="grid gap-3 rounded-lg border border-stone-200 bg-stone-50 p-4 sm:grid-cols-3"
      >
        <label className="space-y-1 text-xs">
          <span className="font-medium text-stone-700">{t.kanbanStatusLabel}</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            data-testid="detail-status-select"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {labelStatus(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-stone-700">{t.kanbanPriorityLabel}</span>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            data-testid="detail-priority-select"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {labelPriority(p)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-stone-700">{t.kanbanAssigneeLabel}</span>
          <select
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            data-testid="detail-assignee-select"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">{t.supportUnassigned}</option>
            {assignees.map((a) => (
              <option key={a.user_id} value={a.user_id}>
                {a.full_name} ({a.email})
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs sm:col-span-3">
          <span className="font-medium text-stone-700">{t.supportResolutionLabel}</span>
          <textarea
            rows={2}
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            placeholder={t.supportResolutionPlaceholder}
            data-testid="detail-resolution-input"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </label>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={busy}
            data-testid="detail-save-btn"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {t.kanbanSaveTicketBtn}
          </button>
        </div>
      </form>

      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
          {t.supportThreadHeading} ({messages.length})
        </h4>
        <div
          data-testid="platform-ticket-thread"
          className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-stone-200 p-3"
        >
          {messages.map((m) => {
            const isPlatform = m.sender_realm === "platform";
            return (
              <div
                key={m.id}
                data-testid={`platform-thread-msg-${m.id}`}
                className={`rounded-lg border p-2.5 text-xs ${
                  isPlatform ? "border-teal-200 bg-teal-50/70" : "border-stone-200 bg-stone-50"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-semibold">
                    {m.sender_name}{" "}
                    <span className="font-mono text-stone-500">({m.sender_email})</span>
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-semibold ${
                      isPlatform ? "bg-teal-700 text-white" : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {isPlatform ? t.supportRealmPlatformBadge : t.supportRealmTenantBadge}
                  </span>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleReply} className="flex items-center gap-2">
          <input
            type="text"
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder={t.supportReplyPlaceholder}
            data-testid="platform-ticket-reply-input"
            className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={busy || !replyBody.trim()}
            data-testid="platform-ticket-reply-send"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {t.supportReplyBtn}
          </button>
        </form>
      </div>
    </section>
  );
}
