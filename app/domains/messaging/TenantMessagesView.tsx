import { useCallback, useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { LifeBuoy, MessageSquare, RefreshCw } from "lucide-react";
import { tenantMessagingApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PHASE4C_ROLES, PHASE4C_ROOMS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { ChatContact, ChatMessage, SupportTicket, SupportTicketDetail } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { TenantChatPanel } from "./TenantChatPanel";
import { TenantSupportTicketsPanel } from "./TenantSupportTicketsPanel";

export function TenantMessagesView() {
  const { dashboard, lastNotification } = useOutletContext<AdminOutletContext>();
  const { token } = useAuth();
  const { t } = useLocale();

  const isTempTech = Boolean(
    dashboard.actor.is_temp_maintenance || dashboard.actor.role === PHASE4C_ROLES.MAINTENANCE_TECH
  );

  const [activeTab, setActiveTab] = useState<"chat" | "support">("chat");
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<SupportTicketDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const lastProcessedNotifIdRef = useRef<string | null>(null);

  const loadChat = useCallback(async () => {
    if (!token) return;
    setError("");
    try {
      const [contactList, msgList] = await Promise.all([
        tenantMessagingApi.listContacts(token),
        selectedPeerId
          ? tenantMessagingApi.listMessages(token, { peer_user_id: selectedPeerId })
          : tenantMessagingApi.listMessages(token, { room_key: PHASE4C_ROOMS.TENANT_GENERAL }),
      ]);
      setContacts(contactList);
      setMessages(msgList);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load team messages");
    }
  }, [token, selectedPeerId]);

  const loadTickets = useCallback(async () => {
    if (!token || isTempTech) return;
    setError("");
    try {
      const list = await tenantMessagingApi.listTickets(token);
      setTickets(list);
      if (selectedTicketId) {
        const detail = await tenantMessagingApi.getTicketDetail(token, selectedTicketId);
        setSelectedDetail(detail);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load support tickets");
    }
  }, [token, isTempTech, selectedTicketId]);

  useEffect(() => {
    void loadChat();
  }, [loadChat]);

  useEffect(() => {
    if (!isTempTech && activeTab === "support") {
      void loadTickets();
    }
  }, [isTempTech, activeTab, loadTickets]);

  useEffect(() => {
    if (!lastNotification || lastNotification.id === lastProcessedNotifIdRef.current) return;
    lastProcessedNotifIdRef.current = lastNotification.id;
    const evType = lastNotification.event_type ?? "";
    if (evType.startsWith("message.tenant")) {
      void loadChat();
    } else if (evType.startsWith("support.") && !isTempTech) {
      void loadTickets();
    }
  }, [lastNotification, loadChat, loadTickets, isTempTech]);

  async function handleSendChat(body: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      await tenantMessagingApi.sendMessage(
        token,
        selectedPeerId
          ? { body, recipient_user_id: selectedPeerId }
          : { body, room_key: PHASE4C_ROOMS.TENANT_GENERAL }
      );
      await loadChat();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateTicket(payload: {
    subject: string;
    description: string;
    category: string;
    priority: string;
    module_code: string;
  }) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const created = await tenantMessagingApi.createTicket(token, payload);
      setMsg(t.supportCreatedSuccess);
      setSelectedTicketId(created.id);
      const [list, detail] = await Promise.all([
        tenantMessagingApi.listTickets(token),
        tenantMessagingApi.getTicketDetail(token, created.id),
      ]);
      setTickets(list);
      setSelectedDetail(detail);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit support ticket");
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectTicket(ticketId: string) {
    if (!token) return;
    setSelectedTicketId(ticketId);
    setError("");
    try {
      const detail = await tenantMessagingApi.getTicketDetail(token, ticketId);
      setSelectedDetail(detail);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load ticket detail");
    }
  }

  async function handleReplyTicket(ticketId: string, body: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      await tenantMessagingApi.replyTicket(token, ticketId, body);
      const detail = await tenantMessagingApi.getTicketDetail(token, ticketId);
      setSelectedDetail(detail);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send ticket reply");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5" data-testid="tenant-messages-view">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-stone-900">{t.msgTitle}</h1>
            <p className="mt-0.5 text-xs text-stone-600">{t.msgSubtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void (activeTab === "chat" ? loadChat() : loadTickets())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t.refresh}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("chat")}
          data-testid="tab-tenant-chat"
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === "chat"
              ? "bg-stone-900 text-white"
              : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {t.msgTabTeamChat}
        </button>
        {!isTempTech && (
          <button
            type="button"
            onClick={() => setActiveTab("support")}
            data-testid="tab-tenant-support"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === "support"
                ? "bg-teal-700 text-white"
                : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            <LifeBuoy className="h-3.5 w-3.5" />
            {t.msgTabSupportTickets}
          </button>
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

      {activeTab === "chat" || isTempTech ? (
        <TenantChatPanel
          contacts={contacts}
          messages={messages}
          selectedPeerId={selectedPeerId}
          currentUserEmail={dashboard.actor.email}
          sending={busy}
          onSelectGeneral={() => setSelectedPeerId(null)}
          onSelectPeer={(peerId) => setSelectedPeerId(peerId)}
          onSendMessage={handleSendChat}
        />
      ) : (
        <TenantSupportTicketsPanel
          tickets={tickets}
          selectedDetail={selectedDetail}
          busy={busy}
          onCreateTicket={handleCreateTicket}
          onSelectTicket={(id) => void handleSelectTicket(id)}
          onReplyTicket={handleReplyTicket}
        />
      )}
    </div>
  );
}
