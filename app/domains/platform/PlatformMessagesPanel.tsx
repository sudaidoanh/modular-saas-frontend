import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Group,
  NavLink,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Hash, Lock, RefreshCw, Send, User } from "lucide-react";
import { platformSupportApi } from "~/core/api/domainApis";
import { PHASE4C_ROOMS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { ChatContact, ChatMessage, NotificationEvent } from "~/core/schemas";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface PlatformMessagesPanelProps {
  token: string;
  currentUserEmail: string;
  lastNotification?: NotificationEvent | null;
}

const BORDER_BOTTOM = { borderBottom: "1px solid var(--mantine-color-default-border)" } as const;
const BORDER_TOP = { borderTop: "1px solid var(--mantine-color-default-border)" } as const;

export function PlatformMessagesPanel({
  token,
  currentUserEmail,
  lastNotification,
}: PlatformMessagesPanelProps) {
  const { locale, t } = useLocale();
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
    <Stack gap="md" data-testid="platform-messages-panel">
      <Paper withBorder radius="md" p="md">
        <Group justify="space-between" align="center" gap="sm" wrap="wrap">
          <div>
            <Title order={2} size="h5">
              {t.platformChatTitle}
            </Title>
            <Text size="xs" c="dimmed">
              {t.platformChatSubtitle}
            </Text>
          </div>
          <Button
            type="button"
            variant="default"
            size="xs"
            onClick={() => void loadChat()}
            leftSection={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.refresh}
          </Button>
        </Group>
      </Paper>

      {error && (
        <Alert color="red" variant="light" radius="md" py="xs">
          <Text size="xs">{error}</Text>
        </Alert>
      )}

      <Box className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Paper withBorder radius="md" p="sm" component="aside">
          <Stack gap="md">
            <Stack gap={4}>
              <Text size="10px" fw={700} tt="uppercase" c="dimmed" px="xs">
                {t.msgChannelsHeading}
              </Text>
              <NavLink
                component="button"
                type="button"
                active={selectedPeerId === null}
                color="teal"
                variant="filled"
                label={t.msgOpsGeneralRoom}
                leftSection={<Hash className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => setSelectedPeerId(null)}
                data-testid="room-platform-ops-general"
                style={{ borderRadius: "var(--mantine-radius-md)" }}
              />
            </Stack>

            <Stack gap={4}>
              <Text size="10px" fw={700} tt="uppercase" c="dimmed" px="xs">
                {t.msgDirectMessagesHeading}
              </Text>
              {peers.map((contact) => {
                const active = selectedPeerId === contact.user_id;
                return (
                  <NavLink
                    key={contact.user_id}
                    component="button"
                    type="button"
                    active={active}
                    color="teal"
                    variant="filled"
                    label={contact.full_name}
                    description={contact.email}
                    leftSection={<User className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => setSelectedPeerId(contact.user_id)}
                    data-testid={`platform-contact-${contact.user_id}`}
                    style={{ borderRadius: "var(--mantine-radius-md)" }}
                  />
                );
              })}
            </Stack>
          </Stack>
        </Paper>

        <Paper withBorder radius="md" className="flex min-h-[420px] flex-col overflow-hidden">
          <Group
            justify="space-between"
            align="center"
            gap="xs"
            px="md"
            py="sm"
            style={BORDER_BOTTOM}
          >
            <Box miw={0}>
              <Text size="sm" fw={700} truncate>
                {selectedPeer ? selectedPeer.full_name : `# ${t.msgOpsGeneralRoom}`}
              </Text>
              <Text size="11px" ff="monospace" c="dimmed" truncate>
                {selectedPeer ? selectedPeer.email : `room: ${PHASE4C_ROOMS.PLATFORM_OPS_GENERAL}`}
              </Text>
            </Box>
            <Badge
              variant="light"
              color="gray"
              size="xs"
              leftSection={<Lock className="h-3 w-3" aria-hidden="true" />}
            >
              {t.platformControlPlaneBadge}
            </Badge>
          </Group>

          <Box
            px="md"
            py={6}
            style={{
              ...BORDER_BOTTOM,
              backgroundColor: "var(--mantine-color-default-hover)",
            }}
          >
            <Text size="11px" c="dimmed">
              {t.msgRealmPlatformIsolatedNote}
            </Text>
          </Box>

          <Box data-testid="platform-chat-feed" className="flex-1 space-y-3 overflow-y-auto p-4">
            {chronologicalMessages.length === 0 ? (
              <Text size="xs" c="dimmed" ta="center" py="xl">
                {t.msgNoMessages}
              </Text>
            ) : (
              chronologicalMessages.map((m) => {
                const isMine = m.sender_email === currentUserEmail;
                return (
                  <Box
                    key={m.id}
                    data-testid={`platform-msg-${m.id}`}
                    className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                  >
                    <Paper
                      withBorder={!isMine}
                      radius="lg"
                      px="sm"
                      py="xs"
                      maw="85%"
                      style={
                        isMine
                          ? {
                              backgroundColor: "var(--mantine-color-teal-filled)",
                              color: "var(--mantine-color-white)",
                            }
                          : undefined
                      }
                    >
                      <Group gap="xs" mb={2} wrap="wrap" style={{ opacity: 0.85 }}>
                        <Text size="10px" fw={600}>
                          {m.sender_name} {isMine ? `(${t.msgYouBadge})` : ""}
                        </Text>
                        <Text size="10px" ff="monospace">
                          {formatLocalizedDateTime(m.created_at, locale)}
                        </Text>
                      </Group>
                      <Text size="xs" lh={1.5} className="whitespace-pre-wrap">
                        {m.body}
                      </Text>
                    </Paper>
                  </Box>
                );
              })
            )}
          </Box>

          <Box component="form" onSubmit={handleSend} p="sm" style={BORDER_TOP}>
            <Group gap="xs" wrap="nowrap">
              <TextInput
                flex={1}
                size="xs"
                value={draft}
                onChange={(e) => setDraft(e.currentTarget.value)}
                placeholder={t.msgInputPlaceholder}
                data-testid="platform-chat-input"
              />
              <Button
                type="submit"
                size="xs"
                loading={sending}
                disabled={sending || !draft.trim()}
                data-testid="platform-chat-send"
                leftSection={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.msgSendBtn}
              </Button>
            </Group>
          </Box>
        </Paper>
      </Box>
    </Stack>
  );
}
