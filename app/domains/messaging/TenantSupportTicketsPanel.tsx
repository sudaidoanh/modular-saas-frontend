import React, { useState } from "react";
import { LifeBuoy, PlusCircle, Send } from "lucide-react";
import {
  SUPPORT_TICKET_MODULES,
  TICKET_CATEGORIES,
  TICKET_CATEGORY_LABEL_KEY,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_BADGE,
  TICKET_PRIORITY_LABEL_KEY,
  TICKET_STATUS_LABEL_KEY,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { SupportTicket, SupportTicketDetail } from "~/core/schemas";

interface TenantSupportTicketsPanelProps {
  tickets: SupportTicket[];
  selectedDetail: SupportTicketDetail | null;
  busy: boolean;
  onCreateTicket: (payload: {
    subject: string;
    description: string;
    category: string;
    priority: string;
    module_code: string;
  }) => Promise<void>;
  onSelectTicket: (ticketId: string) => void;
  onReplyTicket: (ticketId: string, body: string) => Promise<void>;
}

export function TenantSupportTicketsPanel({
  tickets,
  selectedDetail,
  busy,
  onCreateTicket,
  onSelectTicket,
  onReplyTicket,
}: TenantSupportTicketsPanelProps) {
  const { t } = useLocale();
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<string>("investigation");
  const [priority, setPriority] = useState<string>("medium");
  const [moduleCode, setModuleCode] = useState<string>("general");
  const [description, setDescription] = useState("");
  const [replyBody, setReplyBody] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await onCreateTicket({
      subject: subject.trim(),
      description: description.trim(),
      category,
      priority,
      module_code: moduleCode,
    });
    setSubject("");
    setDescription("");
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDetail || !replyBody.trim()) return;
    await onReplyTicket(selectedDetail.ticket.id, replyBody.trim());
    setReplyBody("");
  }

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

  return (
    <div data-testid="tenant-support-tickets-panel" className="space-y-5">
      <form
        onSubmit={handleCreate}
        data-testid="create-support-ticket-form"
        className="space-y-3 rounded-xl border border-stone-200 bg-white p-5"
      >
        <div className="flex items-center gap-2">
          <PlusCircle className="h-4 w-4 text-teal-700" />
          <h2 className="text-sm font-bold text-stone-900">{t.supportCreateTitle}</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs sm:col-span-2">
            <span className="font-medium text-stone-700">{t.supportSubjectLabel}</span>
            <input
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={t.supportSubjectPlaceholder}
              data-testid="ticket-subject-input"
              className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-stone-700">{t.supportCategoryLabel}</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              data-testid="ticket-category-select"
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {labelCategory(c)}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-stone-700">{t.supportPriorityLabel}</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              data-testid="ticket-priority-select"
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
            <span className="font-medium text-stone-700">{t.supportModuleLabel}</span>
            <select
              value={moduleCode}
              onChange={(e) => setModuleCode(e.target.value)}
              data-testid="ticket-module-select"
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {SUPPORT_TICKET_MODULES.map((mod) => (
                <option key={mod} value={mod}>
                  {mod}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs sm:col-span-2 lg:col-span-3">
            <span className="font-medium text-stone-700">{t.supportDescLabel}</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.supportDescPlaceholder}
              data-testid="ticket-description-input"
              className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={busy}
          data-testid="create-ticket-submit-btn"
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
        >
          <LifeBuoy className="h-3.5 w-3.5" /> {t.supportCreateBtn}
        </button>
      </form>

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
            {t.supportTicketsListHeading} ({tickets.length})
          </h3>
          {tickets.length === 0 ? (
            <p className="py-6 text-center text-xs text-stone-400">{t.supportNoTickets}</p>
          ) : (
            <div className="space-y-2">
              {tickets.map((ticket) => {
                const selected = selectedDetail?.ticket.id === ticket.id;
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => onSelectTicket(ticket.id)}
                    data-testid={`tenant-ticket-item-${ticket.id}`}
                    className={`w-full rounded-lg border p-3 text-left transition ${
                      selected
                        ? "border-stone-900 bg-stone-900 text-white"
                        : "border-stone-200 bg-stone-50 text-stone-900 hover:border-stone-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold opacity-80">
                        {ticket.ticket_number}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          selected
                            ? "bg-white/20 text-white"
                            : (TICKET_PRIORITY_BADGE[ticket.priority] ??
                              "bg-stone-100 text-stone-700")
                        }`}
                      >
                        {labelPriority(ticket.priority)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs font-semibold">{ticket.subject}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] opacity-80">
                      <span className="rounded bg-teal-600/15 px-1.5 py-0.5 font-semibold">
                        {labelStatus(ticket.status)}
                      </span>
                      <span>{ticket.assignee_name || t.supportUnassigned}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex min-h-[380px] flex-col rounded-xl border border-stone-200 bg-white">
          {!selectedDetail ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-xs text-stone-400">
              {t.supportSelectTicketPrompt}
            </div>
          ) : (
            <>
              <div className="space-y-1 border-b border-stone-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-teal-800">
                    {selectedDetail.ticket.ticket_number}
                  </span>
                  <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-stone-700">
                    {labelStatus(selectedDetail.ticket.status)}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-stone-900">
                  {selectedDetail.ticket.subject}
                </h3>
                {selectedDetail.ticket.description && (
                  <p className="text-xs text-stone-600">{selectedDetail.ticket.description}</p>
                )}
                {selectedDetail.ticket.resolution_summary && (
                  <p className="rounded bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">
                    <strong>{t.supportResolutionLabel}:</strong>{" "}
                    {selectedDetail.ticket.resolution_summary}
                  </p>
                )}
              </div>

              <div
                data-testid="tenant-ticket-thread"
                className="flex-1 space-y-2.5 overflow-y-auto p-4"
              >
                {selectedDetail.messages.map((m) => {
                  const isPlatform = m.sender_realm === "platform";
                  return (
                    <div
                      key={m.id}
                      data-testid={`ticket-thread-msg-${m.id}`}
                      className={`rounded-xl border p-3 text-xs ${
                        isPlatform
                          ? "border-teal-200 bg-teal-50/70"
                          : "border-stone-200 bg-stone-50"
                      }`}
                    >
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[10px]">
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

              <form
                onSubmit={handleReply}
                className="flex items-center gap-2 border-t border-stone-200 p-3"
              >
                <input
                  type="text"
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder={t.supportReplyPlaceholder}
                  data-testid="tenant-ticket-reply-input"
                  className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy || !replyBody.trim()}
                  data-testid="tenant-ticket-reply-send"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" /> {t.supportReplyBtn}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
