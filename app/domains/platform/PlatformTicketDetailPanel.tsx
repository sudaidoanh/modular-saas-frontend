import React, { useEffect, useRef, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Divider,
  Group,
  NativeSelect,
  Paper,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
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
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";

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
  onReply: (body: string) => Promise<boolean>;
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
  const { locale, t } = useLocale();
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
    if (await onReply(clean)) setReplyBody("");
  }

  return (
    <Stack gap="md" component="section" data-testid="platform-ticket-detail-panel">
      <Group justify="space-between" align="flex-start" gap="xs" wrap="wrap">
        <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
          <Group gap="xs" wrap="wrap">
            <Badge variant="light" color="teal" size="xs" ff="monospace">
              {ticket.ticket_number}
            </Badge>
            <Badge variant="light" color="gray" size="xs" ff="monospace">
              {ticket.company_name} ({ticket.company_slug})
            </Badge>
            <Badge variant="light" color="gray" size="xs" ff="monospace">
              mod={ticket.module_code} · v{ticket.version_lock}
            </Badge>
          </Group>
          <Title order={3} size="h5">
            {ticket.subject}
          </Title>
          <Text size="xs" c="dimmed">
            {ticket.created_by_email} · {labelCategory(ticket.category)} ·{" "}
            {formatLocalizedDateTime(ticket.created_at, locale)}
          </Text>
        </Stack>

        <Button
          type="button"
          variant="default"
          size="xs"
          onClick={onClose}
          data-testid="platform-ticket-detail-close"
          leftSection={<X className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t.kanbanCloseDetailBtn}
        </Button>
      </Group>

      <Divider />

      {staleConflict && <StaleVersionBanner onReload={onReload} reloading={busy} />}

      {ticket.description && (
        <Paper withBorder radius="md" p="sm">
          <Text size="xs" lh={1.5}>
            {ticket.description}
          </Text>
        </Paper>
      )}

      <Paper
        withBorder
        radius="md"
        p="md"
        component="form"
        onSubmit={handleSave}
        data-testid="platform-ticket-edit-form"
      >
        <Stack gap="sm">
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
            <NativeSelect
              size="xs"
              label={t.kanbanStatusLabel}
              value={status}
              onChange={(e) => setStatus(e.currentTarget.value)}
              data-testid="detail-status-select"
              data={TICKET_STATUSES.map((s) => ({ value: s, label: labelStatus(s) }))}
            />

            <NativeSelect
              size="xs"
              label={t.kanbanPriorityLabel}
              value={priority}
              onChange={(e) => setPriority(e.currentTarget.value)}
              data-testid="detail-priority-select"
              data={TICKET_PRIORITIES.map((p) => ({ value: p, label: labelPriority(p) }))}
            />

            <NativeSelect
              size="xs"
              label={t.kanbanAssigneeLabel}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.currentTarget.value)}
              data-testid="detail-assignee-select"
              data={[
                { value: "", label: t.supportUnassigned },
                ...assignees.map((a) => ({
                  value: a.user_id,
                  label: `${a.full_name} (${a.email})`,
                })),
              ]}
            />
          </SimpleGrid>

          <Textarea
            size="xs"
            minRows={2}
            label={t.supportResolutionLabel}
            value={resolution}
            onChange={(e) => setResolution(e.currentTarget.value)}
            placeholder={t.supportResolutionPlaceholder}
            data-testid="detail-resolution-input"
          />

          <Box>
            <Button
              type="submit"
              size="xs"
              loading={busy}
              disabled={busy}
              data-testid="detail-save-btn"
              leftSection={<Save className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.kanbanSaveTicketBtn}
            </Button>
          </Box>
        </Stack>
      </Paper>

      <Stack gap="xs">
        <Text size="xs" fw={700} tt="uppercase" c="dimmed">
          {t.supportThreadHeading} ({messages.length})
        </Text>

        <Paper withBorder radius="md" p="xs" data-testid="platform-ticket-thread">
          <ScrollArea.Autosize mah={288}>
            <Stack gap="xs" p={4}>
              {messages.map((m) => {
                const isPlatform = m.sender_realm === "platform";
                return (
                  <Paper
                    key={m.id}
                    withBorder
                    radius="md"
                    p="xs"
                    data-testid={`platform-thread-msg-${m.id}`}
                    style={
                      isPlatform
                        ? {
                            borderColor: "var(--mantine-color-teal-5)",
                            backgroundColor: "var(--mantine-color-teal-light)",
                          }
                        : undefined
                    }
                  >
                    <Group justify="space-between" align="center" gap="xs" mb={4} wrap="wrap">
                      <Group gap={6} wrap="wrap">
                        <Text size="11px" fw={600}>
                          {m.sender_name}
                        </Text>
                        <Text size="10px" ff="monospace" c="dimmed">
                          ({m.sender_email})
                        </Text>
                        <Text size="10px" ff="monospace" c="dimmed">
                          {formatLocalizedDateTime(m.created_at, locale)}
                        </Text>
                      </Group>
                      <Badge
                        size="xs"
                        variant={isPlatform ? "filled" : "light"}
                        color={isPlatform ? "teal" : "gray"}
                      >
                        {isPlatform ? t.supportRealmPlatformBadge : t.supportRealmTenantBadge}
                      </Badge>
                    </Group>
                    <Text size="xs" lh={1.5} className="whitespace-pre-wrap">
                      {m.body}
                    </Text>
                  </Paper>
                );
              })}
            </Stack>
          </ScrollArea.Autosize>
        </Paper>

        <Box component="form" onSubmit={handleReply}>
          <Group gap="xs" wrap="nowrap">
            <TextInput
              flex={1}
              size="xs"
              value={replyBody}
              onChange={(e) => setReplyBody(e.currentTarget.value)}
              placeholder={t.platformReplyToTenantPlaceholder}
              data-testid="platform-ticket-reply-input"
            />
            <Button
              type="submit"
              size="xs"
              color="teal"
              loading={busy}
              disabled={busy || !replyBody.trim()}
              data-testid="platform-ticket-reply-send"
              leftSection={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.supportReplyBtn}
            </Button>
          </Group>
        </Box>
      </Stack>
    </Stack>
  );
}
