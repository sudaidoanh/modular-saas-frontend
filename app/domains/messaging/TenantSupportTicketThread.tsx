import React, { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Send } from "lucide-react";
import { TICKET_PRIORITY_LABEL_KEY } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { SupportTicketDetail } from "~/core/schemas";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface TenantSupportTicketThreadProps {
  selectedDetail: SupportTicketDetail | null;
  busy: boolean;
  onReplyTicket: (ticketId: string, body: string) => Promise<void>;
}

const PRI: Record<string, string> = { low: "gray", medium: "blue", high: "orange", urgent: "red" };
const TEAL_BG = {
  borderColor: "var(--mantine-color-teal-5)",
  backgroundColor: "var(--mantine-color-teal-light)",
};

export function TenantSupportTicketThread({
  selectedDetail,
  busy,
  onReplyTicket,
}: TenantSupportTicketThreadProps) {
  const { locale, t } = useLocale();
  const [replyBody, setReplyBody] = useState("");
  const active = selectedDetail?.ticket ?? null;

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !replyBody.trim()) return;
    await onReplyTicket(active.id, replyBody.trim());
    setReplyBody("");
  }

  return (
    <Paper withBorder radius="md" className="flex min-h-[380px] flex-col overflow-hidden">
      {!selectedDetail || !active ? (
        <Text size="xs" c="dimmed" ta="center" m="auto" p="xl">
          {t.supportSelectTicketPrompt}
        </Text>
      ) : (
        <>
          <Stack gap={6} p="md">
            <Group justify="space-between" gap="xs" wrap="wrap">
              <Text ff="monospace" size="xs" fw={700} c="teal">
                {active.ticket_number}
              </Text>
              <Group gap="xs">
                <Badge variant="light" radius="sm" size="xs" color={PRI[active.priority] ?? "gray"}>
                  {t[
                    TICKET_PRIORITY_LABEL_KEY[
                      active.priority as keyof typeof TICKET_PRIORITY_LABEL_KEY
                    ]
                  ] ?? active.priority}
                </Badge>
                <StatusBadge value={active.status} size="xs" />
              </Group>
            </Group>
            <Title order={3} size="h6">
              {active.subject}
            </Title>
            {active.description && (
              <Text size="xs" c="dimmed">
                {active.description}
              </Text>
            )}
            {active.resolution_summary && (
              <Alert color="teal" variant="light" radius="md" p="xs">
                <Text size="xs">
                  <strong>{t.supportResolutionLabel}:</strong> {active.resolution_summary}
                </Text>
              </Alert>
            )}
          </Stack>
          <Divider />
          <ScrollArea style={{ flex: 1 }} p="md" data-testid="tenant-ticket-thread">
            <Stack gap="sm">
              {selectedDetail.messages.map((m) => (
                <Paper
                  key={m.id}
                  withBorder
                  radius="md"
                  p="sm"
                  data-testid={`ticket-thread-msg-${m.id}`}
                  style={m.sender_realm === "platform" ? TEAL_BG : undefined}
                >
                  <Group justify="space-between" gap="xs" wrap="wrap" mb={4}>
                    <Text size="11px" fw={600}>
                      {m.sender_name}{" "}
                      <Text span ff="monospace" size="10px" c="dimmed">
                        ({m.sender_email}) · {formatLocalizedDateTime(m.created_at, locale)}
                      </Text>
                    </Text>
                    <Badge
                      variant={m.sender_realm === "platform" ? "filled" : "light"}
                      color={m.sender_realm === "platform" ? "teal" : "gray"}
                      size="xs"
                      radius="sm"
                    >
                      {m.sender_realm === "platform"
                        ? t.supportRealmPlatformBadge
                        : t.supportRealmTenantBadge}
                    </Badge>
                  </Group>
                  <Text size="xs" className="whitespace-pre-wrap leading-relaxed">
                    {m.body}
                  </Text>
                </Paper>
              ))}
            </Stack>
          </ScrollArea>
          <Divider />
          <form onSubmit={handleReply}>
            <Group gap="xs" wrap="nowrap" p="sm">
              <TextInput
                style={{ flex: 1 }}
                size="xs"
                value={replyBody}
                onChange={(e) => setReplyBody(e.currentTarget.value)}
                placeholder={t.supportReplyPlaceholder}
                data-testid="tenant-ticket-reply-input"
              />
              <Button
                type="submit"
                size="xs"
                color="teal"
                disabled={busy || !replyBody.trim()}
                data-testid="tenant-ticket-reply-send"
                leftSection={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.supportReplyBtn}
              </Button>
            </Group>
          </form>
        </>
      )}
    </Paper>
  );
}
