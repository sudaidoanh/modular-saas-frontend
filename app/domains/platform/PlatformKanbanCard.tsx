import { Badge, Group, NativeSelect, Paper, Text, UnstyledButton } from "@mantine/core";
import { GripVertical } from "lucide-react";
import { TICKET_PRIORITY_LABEL_KEY } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { SupportTicket } from "~/core/schemas";

interface PlatformKanbanCardProps {
  ticket: SupportTicket;
  statusOptions: { value: string; label: string }[];
  busy: boolean;
  isDragging: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onOpen: () => void;
  onMove: (nextStatus: string) => void;
}

const PRIO_COLOR = { low: "gray", medium: "blue", high: "orange", urgent: "red" } as const;
const prioColor = (p: string) => PRIO_COLOR[p as keyof typeof PRIO_COLOR] ?? "gray";
const BORDER_TOP = { borderTop: "1px solid var(--mantine-color-default-border)" } as const;

export function PlatformKanbanCard({
  ticket,
  statusOptions,
  busy,
  isDragging,
  onDragStart,
  onDragEnd,
  onOpen,
  onMove,
}: PlatformKanbanCardProps) {
  const { t } = useLocale();
  const labelPriority = (p: string) =>
    t[TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY]] ?? p;

  return (
    <Paper
      withBorder
      radius="md"
      p="sm"
      shadow="xs"
      draggable={!busy}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      data-testid={`kanban-ticket-${ticket.id}`}
      style={{ cursor: busy ? "default" : "grab", opacity: isDragging ? 0.55 : 1 }}
    >
      <UnstyledButton
        type="button"
        w="100%"
        onClick={onOpen}
        data-testid={`kanban-open-${ticket.id}`}
      >
        <Group justify="space-between" gap="xs">
          <Group gap={4} wrap="nowrap">
            <GripVertical className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
            <Text size="xs" ff="monospace" fw={700} c="teal">
              {ticket.ticket_number}
            </Text>
          </Group>
          <Badge size="xs" variant="light" color={prioColor(ticket.priority)}>
            {labelPriority(ticket.priority)}
          </Badge>
        </Group>
        <Text size="xs" fw={600} mt={6} lineClamp={2} className="hover:underline">
          {ticket.subject}
        </Text>
        <Group justify="space-between" gap={4} mt={6} wrap="wrap">
          <Badge size="xs" variant="outline" color="gray" ff="monospace">
            {ticket.company_name}
          </Badge>
          <Text size="11px" ff="monospace" c="dimmed">
            {ticket.assignee_name || t.supportUnassigned} · v{ticket.version_lock}
          </Text>
        </Group>
      </UnstyledButton>
      <Group justify="space-between" gap="xs" mt="xs" pt="xs" style={BORDER_TOP}>
        <Text size="11px" c="dimmed">
          {t.kanbanMoveToLabel}:
        </Text>
        <NativeSelect
          size="xs"
          aria-label={`${t.kanbanMoveToLabel} ${ticket.ticket_number}`}
          value={ticket.status}
          disabled={busy}
          onChange={(e) => onMove(e.currentTarget.value)}
          data-testid={`kanban-move-${ticket.id}`}
          data={statusOptions}
        />
      </Group>
    </Paper>
  );
}
