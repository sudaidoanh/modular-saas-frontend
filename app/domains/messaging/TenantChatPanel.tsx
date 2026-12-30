import React, { useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Divider,
  Grid,
  Group,
  NavLink,
  Paper,
  ScrollArea,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { Hash, Lock, Send, User } from "lucide-react";
import { PHASE4C_ROOMS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { ChatContact, ChatMessage } from "~/core/schemas";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface TenantChatPanelProps {
  contacts: ChatContact[];
  messages: ChatMessage[];
  selectedPeerId: string | null;
  currentUserEmail: string;
  sending: boolean;
  onSelectGeneral: () => void;
  onSelectPeer: (peerUserId: string) => void;
  onSendMessage: (body: string) => Promise<void>;
}

export function TenantChatPanel({
  contacts,
  messages,
  selectedPeerId,
  currentUserEmail,
  sending,
  onSelectGeneral,
  onSelectPeer,
  onSendMessage,
}: TenantChatPanelProps) {
  const { locale, t } = useLocale();
  const [draft, setDraft] = useState("");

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    await onSendMessage(clean);
    setDraft("");
  }

  return (
    <Grid gutter="md" data-testid="tenant-chat-panel">
      <Grid.Col span={{ base: 12, lg: 4 }}>
        <Paper component="aside" withBorder radius="md" p="sm">
          <Stack gap="xs">
            <div>
              <Text size="10px" fw={700} tt="uppercase" c="dimmed" px="xs" mb={4}>
                {t.msgChannelsHeading}
              </Text>
              <NavLink
                component="button"
                type="button"
                active={selectedPeerId === null}
                color="teal"
                variant="light"
                onClick={onSelectGeneral}
                data-testid="room-tenant-general"
                leftSection={<Hash className="h-3.5 w-3.5" aria-hidden="true" />}
                label={
                  <Text size="xs" fw={600} truncate="end">
                    {t.msgTeamGeneralRoom}
                  </Text>
                }
                style={{ borderRadius: "var(--mantine-radius-md)" }}
              />
            </div>

            <div>
              <Text size="10px" fw={700} tt="uppercase" c="dimmed" px="xs" mt="xs" mb={4}>
                {t.msgDirectMessagesHeading}
              </Text>
              <Stack gap={4}>
                {peers.map((contact) => (
                  <NavLink
                    key={contact.user_id}
                    component="button"
                    type="button"
                    active={selectedPeerId === contact.user_id}
                    color="teal"
                    variant="light"
                    onClick={() => onSelectPeer(contact.user_id)}
                    data-testid={`tenant-contact-${contact.user_id}`}
                    leftSection={<User className="h-3.5 w-3.5" aria-hidden="true" />}
                    label={
                      <Text size="xs" fw={600} truncate="end">
                        {contact.full_name}
                      </Text>
                    }
                    description={
                      <Text ff="monospace" size="10px" truncate="end">
                        {contact.email}
                      </Text>
                    }
                    rightSection={
                      contact.is_temp_maintenance ? (
                        <Badge variant="light" color="orange" size="xs" radius="sm">
                          {t.msgTempTechBadge}
                        </Badge>
                      ) : undefined
                    }
                    style={{ borderRadius: "var(--mantine-radius-md)" }}
                  />
                ))}
              </Stack>
            </div>
          </Stack>
        </Paper>
      </Grid.Col>

      <Grid.Col span={{ base: 12, lg: 8 }}>
        <Paper
          withBorder
          radius="md"
          style={{
            display: "flex",
            flexDirection: "column",
            minHeight: 420,
            overflow: "hidden",
          }}
        >
          <Group justify="space-between" align="center" gap="xs" wrap="wrap" px="md" py="sm">
            <div>
              <Text size="sm" fw={700}>
                {selectedPeer ? selectedPeer.full_name : `# ${t.msgTeamGeneralRoom}`}
              </Text>
              <Text ff="monospace" size="11px" c="dimmed">
                {selectedPeer ? selectedPeer.email : `#${PHASE4C_ROOMS.TENANT_GENERAL}`}
              </Text>
            </div>
            <Badge
              variant="light"
              color="gray"
              radius="xl"
              size="xs"
              leftSection={<Lock className="h-3 w-3" aria-hidden="true" />}
            >
              {t.isolationForcedBadge}
            </Badge>
          </Group>

          <Divider />
          <Box px="md" py={6} bg="var(--mantine-color-default-hover)">
            <Text size="11px" c="dimmed">
              {t.msgRealmTenantIsolatedNote}
            </Text>
          </Box>
          <Divider />

          <ScrollArea style={{ flex: 1 }} p="md" data-testid="tenant-chat-feed">
            {chronologicalMessages.length === 0 ? (
              <Text size="xs" c="dimmed" ta="center" py="xl">
                {t.msgNoMessages}
              </Text>
            ) : (
              <Stack gap="sm">
                {chronologicalMessages.map((m) => {
                  const isMine = m.sender_email === currentUserEmail;
                  return (
                    <Box
                      key={m.id}
                      data-testid={`tenant-msg-${m.id}`}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: isMine ? "flex-end" : "flex-start",
                      }}
                    >
                      <Paper
                        radius="md"
                        px="sm"
                        py="xs"
                        maw="85%"
                        withBorder={!isMine}
                        bg={
                          isMine
                            ? "var(--mantine-color-teal-filled)"
                            : "var(--mantine-color-default-hover)"
                        }
                        c={isMine ? "white" : undefined}
                      >
                        <Group gap="xs" mb={2} wrap="wrap">
                          <Text size="10px" fw={600} c={isMine ? "white" : undefined}>
                            {m.sender_name} {isMine ? `(${t.msgYouBadge})` : ""}
                          </Text>
                          <Text ff="monospace" size="10px" c={isMine ? "gray.2" : "dimmed"}>
                            {formatLocalizedDateTime(m.created_at, locale)}
                          </Text>
                        </Group>
                        <Text
                          size="xs"
                          c={isMine ? "white" : undefined}
                          style={{ whiteSpace: "pre-wrap", lineHeight: 1.5 }}
                        >
                          {m.body}
                        </Text>
                      </Paper>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </ScrollArea>

          <Divider />
          <Box component="form" onSubmit={handleSubmit} p="sm">
            <Group gap="xs" wrap="nowrap">
              <TextInput
                style={{ flex: 1 }}
                size="xs"
                value={draft}
                onChange={(e) => setDraft(e.currentTarget.value)}
                placeholder={t.msgInputPlaceholder}
                data-testid="tenant-chat-input"
              />
              <Button
                type="submit"
                size="xs"
                color="teal"
                loading={sending}
                disabled={sending || !draft.trim()}
                data-testid="tenant-chat-send"
                leftSection={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.msgSendBtn}
              </Button>
            </Group>
          </Box>
        </Paper>
      </Grid.Col>
    </Grid>
  );
}
