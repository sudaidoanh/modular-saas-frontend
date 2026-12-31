import React, { useState } from "react";
import {
  Badge,
  Button,
  Group,
  NativeSelect,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { LifeBuoy, PlusCircle } from "lucide-react";
import {
  SUPPORT_TICKET_MODULES,
  TICKET_CATEGORIES,
  TICKET_CATEGORY_LABEL_KEY,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_LABEL_KEY,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { SupportTicket, SupportTicketDetail } from "~/core/schemas";
import { StatusBadge } from "~/core/ui/StatusBadge";
import { TenantSupportKanbanBoard } from "./TenantSupportKanbanBoard";
import { TenantSupportTicketThread } from "./TenantSupportTicketThread";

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
  const { t } = useLocale();
  const [form, setForm] = useState(INIT_FORM);
  const [viewMode, setViewMode] = useState<"list" | "board">("list");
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

  const threadPanel = (
    <TenantSupportTicketThread
      selectedDetail={selectedDetail}
      busy={busy}
      onReplyTicket={onReplyTicket}
    />
  );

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

      <Group justify="space-between" align="center" gap="xs" wrap="wrap">
        <Text size="xs" fw={700} tt="uppercase" c="dimmed">
          {t.supportTicketsListHeading} ({tickets.length})
          {viewMode === "board" ? ` · ${t.supportOpenThreadHint}` : ""}
        </Text>
        <SegmentedControl
          size="xs"
          value={viewMode}
          onChange={(val) => setViewMode(val as "list" | "board")}
          data-testid="tenant-support-view-switch"
          data={[
            { value: "list", label: t.kanbanViewList },
            { value: "board", label: t.kanbanViewBoard },
          ]}
        />
      </Group>

      {viewMode === "board" ? (
        <Stack gap="md">
          <TenantSupportKanbanBoard
            tickets={tickets}
            activeTicketId={active?.id ?? null}
            onSelectTicket={onSelectTicket}
          />
          {threadPanel}
        </Stack>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <Paper withBorder radius="md" p="md">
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
          {threadPanel}
        </div>
      )}
    </Stack>
  );
}
