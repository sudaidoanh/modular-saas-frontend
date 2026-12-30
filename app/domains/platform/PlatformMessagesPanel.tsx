import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Hash, Lock, RefreshCw, Send, User } from "lucide-react";
import { platformSupportApi } from "~/core/api/domainApis";
import { PHASE4C_ROOMS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { ChatContact, ChatMessage, NotificationEvent } from "~/core/schemas";

interface PlatformMessagesPanelProps {
  token: string;
  currentUserEmail: string;
  lastNotification?: NotificationEvent | null;
}

function formatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function PlatformMessagesPanel({
  token,
  currentUserEmail,
  lastNotification,
}: PlatformMessagesPanelProps) {
  const { t } = useLocale();
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadChat = useCallback(async () => {
    setError("");
    try {
      const [contactList, msgList] = await Promise.all([
        platformSupportApi.listContacts(token),
        selectedPeerId
          ? platformSupportApi.listMessages(token, { peer_user_id: selectedPeerId })
          : platformSupportApi.listMessages(token, {
              room_key: PHASE4C_ROOMS.PLATFORM_OPS_GENERAL,
            }),
      ]);
      setContacts(contactList);
      setMessages(msgList);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load platform messages");
    }
  }, [token, selectedPeerId]);

  useEffect(() => {
    void loadChat();
  }, [loadChat]);

  useEffect(() => {
    if (lastNotification?.event_type === "message.platform_received") {
      void loadChat();
    }
  }, [lastNotification, loadChat]);

  const peers = useMemo(() => contacts.filter((c) => !c.is_self), [contacts]);
  const selectedPeer = useMemo(
    () => peers.find((c) => c.user_id === selectedPeerId) ?? null,
    [peers, selectedPeerId]
  );

  const chronologicalMessages = useMemo(() => {
    return [...messages].sort((a, b) => {
      const ta = a.created_at ? Date.parse(a.created_at) : 0;
      const tb = b.created_at ? Date.parse(b.created_at) : 0;
      return ta - tb;
    });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    setSending(true);
    setError("");
    try {
      await platformSupportApi.sendMessage(
        token,
        selectedPeerId
          ? { body: clean, recipient_user_id: selectedPeerId }
          : { body: clean, room_key: PHASE4C_ROOMS.PLATFORM_OPS_GENERAL }
      );
      setDraft("");
      await loadChat();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send platform message");
    } finally {
      setSending(false);
    }
  }

  return (
    <div data-testid="platform-messages-panel" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-4">
        <div>
          <h2 className="text-sm font-bold text-stone-900">{t.platformChatTitle}</h2>
          <p className="text-xs text-stone-500">{t.platformChatSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void loadChat()}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t.refresh}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="space-y-4 rounded-xl border border-stone-200 bg-white p-3">
          <div className="space-y-1">
            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
              {t.msgChannelsHeading}
            </p>
            <button
              type="button"
              onClick={() => setSelectedPeerId(null)}
              data-testid="room-platform-ops-general"
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold ${
                selectedPeerId === null
                  ? "bg-stone-900 text-white"
                  : "text-stone-700 hover:bg-stone-100"
              }`}
            >
              <Hash className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.msgOpsGeneralRoom}</span>
            </button>
          </div>

          <div className="space-y-1">
            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
              {t.msgDirectMessagesHeading}
            </p>
            {peers.map((contact) => {
              const active = selectedPeerId === contact.user_id;
              return (
                <button
                  key={contact.user_id}
                  type="button"
                  onClick={() => setSelectedPeerId(contact.user_id)}
                  data-testid={`platform-contact-${contact.user_id}`}
                  className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs ${
                    active ? "bg-teal-700 text-white" : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <User className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{contact.full_name}</span>
                    <span
                      className={`block truncate font-mono text-[10px] ${
                        active ? "text-teal-100" : "text-stone-500"
                      }`}
                    >
                      {contact.email}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="flex min-h-[420px] flex-col rounded-xl border border-stone-200 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-stone-900">
                {selectedPeer ? selectedPeer.full_name : `# ${t.msgOpsGeneralRoom}`}
              </p>
              <p className="font-mono text-[11px] text-stone-500">
                {selectedPeer ? selectedPeer.email : `room: ${PHASE4C_ROOMS.PLATFORM_OPS_GENERAL}`}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-medium text-stone-600">
              <Lock className="h-3 w-3" />
              Control Plane
            </span>
          </div>

          <p className="border-b border-stone-100 bg-stone-50 px-4 py-1.5 text-[11px] text-stone-500">
            {t.msgRealmPlatformIsolatedNote}
          </p>

          <div data-testid="platform-chat-feed" className="flex-1 space-y-3 overflow-y-auto p-4">
            {chronologicalMessages.length === 0 ? (
              <p className="py-10 text-center text-xs text-stone-400">{t.msgNoMessages}</p>
            ) : (
              chronologicalMessages.map((m) => {
                const isMine = m.sender_email === currentUserEmail;
                return (
                  <div
                    key={m.id}
                    data-testid={`platform-msg-${m.id}`}
                    className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-3.5 py-2 text-xs ${
                        isMine
                          ? "bg-stone-900 text-white"
                          : "border border-stone-200 bg-stone-50 text-stone-900"
                      }`}
                    >
                      <div className="mb-0.5 flex items-center gap-2 text-[10px] opacity-80">
                        <span className="font-semibold">
                          {m.sender_name} {isMine ? `(${t.msgYouBadge})` : ""}
                        </span>
                        <span className="font-mono">{formatTime(m.created_at)}</span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-stone-200 p-3"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t.msgInputPlaceholder}
              data-testid="platform-chat-input"
              className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              data-testid="platform-chat-send"
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {t.msgSendBtn}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
