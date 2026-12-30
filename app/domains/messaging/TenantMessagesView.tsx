import { useCallback, useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { Alert, Button, Group, Stack, Tabs, Text, ThemeIcon, Title } from "@mantine/core";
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

  const effectiveTab: "chat" | "support" = isTempTech ? "chat" : activeTab;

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
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    }
  }, [token, selectedPeerId, t.auditLoadFailed]);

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
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    }
  }, [token, isTempTech, selectedTicketId, t.auditLoadFailed]);

  useEffect(() => {
    void loadChat();
  }, [loadChat]);

  useEffect(() => {
    if (!isTempTech && effectiveTab === "support") {
      void loadTickets();
    }
  }, [isTempTech, effectiveTab, loadTickets]);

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
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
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
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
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
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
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
      setError(err instanceof Error ? err.message : t.auditLoadFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack gap="md" data-testid="tenant-messages-view">
      <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
        <Group align="flex-start" gap="sm" wrap="nowrap">
          <ThemeIcon variant="light" color="teal" size="lg" radius="md">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </ThemeIcon>
          <div>
            <Title order={1} size="h2">
              {t.msgTitle}
            </Title>
            <Text size="xs" c="dimmed" mt={2}>
              {t.msgSubtitle}
            </Text>
          </div>
        </Group>
        <Button
          type="button"
          variant="default"
          size="xs"
          leftSection={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => void (effectiveTab === "chat" ? loadChat() : loadTickets())}
        >
          {t.refresh}
        </Button>
      </Group>

      <Tabs
        keepMounted={false}
        value={effectiveTab}
        onChange={(next) => {
          if (next === "chat" || (next === "support" && !isTempTech)) {
            setActiveTab(next);
          }
        }}
      >
        <Tabs.List mb="md">
          <Tabs.Tab
            value="chat"
            data-testid="tab-tenant-chat"
            leftSection={<MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.msgTabTeamChat}
          </Tabs.Tab>
          {!isTempTech && (
            <Tabs.Tab
              value="support"
              data-testid="tab-tenant-support"
              leftSection={<LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.msgTabSupportTickets}
            </Tabs.Tab>
          )}
        </Tabs.List>

        {msg && (
          <Alert color="teal" variant="light" radius="md" mb="md">
            {msg}
          </Alert>
        )}
        {error && (
          <Alert color="red" variant="light" radius="md" mb="md">
            {error}
          </Alert>
        )}

        <Tabs.Panel value="chat">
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
        </Tabs.Panel>

        {!isTempTech && (
          <Tabs.Panel value="support">
            <TenantSupportTicketsPanel
              tickets={tickets}
              selectedDetail={selectedDetail}
              busy={busy}
              onCreateTicket={handleCreateTicket}
              onSelectTicket={(id) => void handleSelectTicket(id)}
              onReplyTicket={handleReplyTicket}
            />
          </Tabs.Panel>
        )}
      </Tabs>
    </Stack>
  );
}
