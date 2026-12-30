import React, { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  NativeSelect,
  Paper,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { LifeBuoy, PlusCircle, Send } from "lucide-react";
import {
  SUPPORT_TICKET_MODULES,
  TICKET_CATEGORIES,
  TICKET_CATEGORY_LABEL_KEY,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_LABEL_KEY,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { SupportTicket, SupportTicketDetail } from "~/core/schemas";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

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

const PRI: Record<string, string> = { low: "gray", medium: "blue", high: "orange", urgent: "red" };
const TEAL_BG = {
  borderColor: "var(--mantine-color-teal-5)",
  backgroundColor: "var(--mantine-color-teal-light)",
};
const MODULE_DATA = [...SUPPORT_TICKET_MODULES];
const INIT_FORM = {
  subject: "",
  category: "investigation",
  priority: "medium",
  moduleCode: "general",
  description: "",
};

export function TenantSupportTicketsPanel(props: TenantSupportTicketsPanelProps) {
  const { tickets, selectedDetail, busy, onCreateTicket, onSelectTicket, onReplyTicket } = props;
  const { locale, t } = useLocale();
  const [form, setForm] = useState(INIT_FORM);
  const [replyBody, setReplyBody] = useState("");
  const active = selectedDetail?.ticket ?? null;
  const setField = (k: keyof typeof INIT_FORM, v: string) => setForm((p) => ({ ...p, [k]: v }));
  const catData = TICKET_CATEGORIES.map((c) => ({
    value: c,
    label: t[TICKET_CATEGORY_LABEL_KEY[c]],
  }));
  const priData = TICKET_PRIORITIES.map((p) => ({
    value: p,
    label: t[TICKET_PRIORITY_LABEL_KEY[p]],
  }));

  const priorityBadge = (p: string) => (
    <Badge variant="light" radius="sm" size="xs" color={PRI[p] ?? "gray"}>
      {t[TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY]] ?? p}
    </Badge>
  );

  const renderSelect = (
    k: "category" | "priority" | "moduleCode",
    label: string,
    testId: string,
    data: { value: string; label: string }[] | string[]
  ) => (
    <NativeSelect
      size="xs"
      label={label}
      value={form[k]}
      onChange={(e) => setField(k, e.currentTarget.value)}
      data={data}
      data-testid={testId}
    />
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await onCreateTicket({
      subject: form.subject.trim(),
      description: form.description.trim(),
      category: form.category,
      priority: form.priority,
      module_code: form.moduleCode,
    });
    setForm((prev) => ({ ...prev, subject: "", description: "" }));
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !replyBody.trim()) return;
    await onReplyTicket(active.id, replyBody.trim());
    setReplyBody("");
  }

  return (
    <Stack gap="md" data-testid="tenant-support-tickets-panel">
      <Paper
        component="form"
        withBorder
        radius="md"
        p="lg"
        onSubmit={handleCreate}
        data-testid="create-support-ticket-form"
      >
        <Stack gap="sm">
          <Group gap="xs">
            <PlusCircle className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <Title order={2} size="h5">
              {t.supportCreateTitle}
            </Title>
          </Group>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TextInput
              className="sm:col-span-2"
              size="xs"
              required
              withAsterisk={false}
              minLength={3}
              label={t.supportSubjectLabel}
              value={form.subject}
              onChange={(e) => setField("subject", e.currentTarget.value)}
              placeholder={t.supportSubjectPlaceholder}
              data-testid="ticket-subject-input"
            />
            {renderSelect("category", t.supportCategoryLabel, "ticket-category-select", catData)}
            {renderSelect("priority", t.supportPriorityLabel, "ticket-priority-select", priData)}
            {renderSelect("moduleCode", t.supportModuleLabel, "ticket-module-select", MODULE_DATA)}
            <Textarea
              className="sm:col-span-2 lg:col-span-3"
              size="xs"
              rows={2}
              label={t.supportDescLabel}
              value={form.description}
              onChange={(e) => setField("description", e.currentTarget.value)}
              placeholder={t.supportDescPlaceholder}
              data-testid="ticket-description-input"
            />
          </div>
          <Button
            type="submit"
            size="xs"
            color="teal"
            w="fit-content"
            disabled={busy}
            data-testid="create-ticket-submit-btn"
            leftSection={<LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.supportCreateBtn}
          </Button>
        </Stack>
      </Paper>

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Paper withBorder radius="md" p="md">
          <Text size="xs" fw={700} tt="uppercase" c="dimmed" mb="sm">
            {t.supportTicketsListHeading} ({tickets.length})
          </Text>
          {tickets.length === 0 ? (
            <Text size="xs" c="dimmed" ta="center" py="lg">
              {t.supportNoTickets}
            </Text>
          ) : (
            <Stack gap="xs">
              {tickets.map((ticket) => (
                <Paper
                  key={ticket.id}
                  component="button"
                  type="button"
                  withBorder
                  radius="md"
                  p="sm"
                  className="w-full cursor-pointer text-left"
                  onClick={() => onSelectTicket(ticket.id)}
                  data-testid={`tenant-ticket-item-${ticket.id}`}
                  style={active?.id === ticket.id ? TEAL_BG : undefined}
                >
                  <Group justify="space-between" gap="xs">
                    <Text ff="monospace" size="11px" fw={700} c="dimmed">
                      {ticket.ticket_number}
                    </Text>
                    {priorityBadge(ticket.priority)}
                  </Group>
                  <Text size="xs" fw={600} lineClamp={2} mt={4}>
                    {ticket.subject}
                  </Text>
                  <Group justify="space-between" gap="xs" mt="xs">
                    <StatusBadge value={ticket.status} size="xs" />
                    <Text size="11px" c="dimmed">
                      {ticket.assignee_name || t.supportUnassigned}
                    </Text>
                  </Group>
                </Paper>
              ))}
            </Stack>
          )}
        </Paper>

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
                    {priorityBadge(active.priority)}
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
      </div>
    </Stack>
  );
}
