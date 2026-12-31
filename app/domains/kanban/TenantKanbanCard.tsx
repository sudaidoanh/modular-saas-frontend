import { Avatar, Badge, Group, NativeSelect, Paper, Text, UnstyledButton } from "@mantine/core";
import dayjs from "dayjs";
import { Building2, Calendar, GripVertical, MessageSquare } from "lucide-react";
import { TICKET_PRIORITY_LABEL_KEY } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TenantKanbanTask } from "~/core/schemas";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface TenantKanbanCardProps {
  task: TenantKanbanTask;
  statusOptions: { value: string; label: string }[];
  readOnly: boolean;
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

function getInitials(name: string | null | undefined): string {
  if (!name?.trim()) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function isTaskOverdue(task: TenantKanbanTask): boolean {
  if (!task.due_date || task.status === "done") return false;
  const due = dayjs(task.due_date);
  return due.isValid() && due.isBefore(dayjs().startOf("day"));
}

export function TenantKanbanCard({
  task,
  statusOptions,
  readOnly,
  busy,
  isDragging,
  onDragStart,
  onDragEnd,
  onOpen,
  onMove,
}: TenantKanbanCardProps) {
  const { locale, t } = useLocale();
  const labelPriority = (p: string) =>
    t[TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY]] ?? p;
  const overdue = isTaskOverdue(task);

  return (
    <Paper
      withBorder
      radius="md"
      p="sm"
      shadow="xs"
      draggable={!readOnly && !busy}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      data-testid={`tenant-kanban-card-${task.id}`}
      style={{
        cursor: readOnly || busy ? "default" : "grab",
        opacity: isDragging ? 0.55 : 1,
      }}
    >
      <UnstyledButton
        type="button"
        w="100%"
        onClick={onOpen}
        data-testid={`tenant-kanban-open-${task.id}`}
      >
        <Group justify="space-between" gap="xs">
          <Group gap={4} wrap="nowrap">
            {!readOnly && (
              <GripVertical className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
            )}
            <Text size="xs" ff="monospace" fw={700} c="teal">
              {task.task_number}
            </Text>
          </Group>
          <Badge size="xs" variant="light" color={prioColor(task.priority)}>
            {labelPriority(task.priority)}
          </Badge>
        </Group>

        <Text size="xs" fw={600} mt={6} lineClamp={2} className="hover:underline">
          {task.title}
        </Text>

        {(task.tags.length > 0 || task.branch_name || task.due_date) && (
          <Group gap={4} mt={6} wrap="wrap">
            {task.due_date && (
              <Badge
                size="xs"
                variant="light"
                color={overdue ? "red" : "gray"}
                leftSection={<Calendar className="h-2.5 w-2.5" aria-hidden="true" />}
                data-testid={`tenant-kanban-due-${task.id}`}
              >
                {formatLocalizedDateTime(task.due_date, locale, false)}
                {overdue ? ` · ${t.kanbanOverdueBadge}` : ""}
              </Badge>
            )}
            {task.branch_name && (
              <Badge
                size="xs"
                variant="outline"
                color="gray"
                leftSection={<Building2 className="h-2.5 w-2.5" aria-hidden="true" />}
              >
                {task.branch_name}
              </Badge>
            )}
            {task.tags.map((tag) => (
              <Badge key={tag} size="xs" variant="light" color="teal">
                {tag}
              </Badge>
            ))}
          </Group>
        )}

        <Group justify="space-between" gap="xs" mt="xs">
          <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
            <Avatar size={20} radius="xl" color={task.assignee_name ? "teal" : "gray"}>
              <Text size="9px" fw={700}>
                {getInitials(task.assignee_name)}
              </Text>
            </Avatar>
            <Text size="11px" c="dimmed" truncate>
              {task.assignee_name || t.supportUnassigned}
            </Text>
          </Group>
          <Group gap={6} wrap="nowrap">
            <Group gap={3} wrap="nowrap">
              <MessageSquare className="h-3 w-3 text-stone-400" aria-hidden="true" />
              <Text size="11px" ff="monospace" c="dimmed">
                {task.comment_count}
              </Text>
            </Group>
            <Text size="10px" ff="monospace" c="dimmed">
              v{task.version_lock}
            </Text>
          </Group>
        </Group>
      </UnstyledButton>

      {!readOnly && (
        <Group justify="space-between" gap="xs" mt="xs" pt="xs" style={BORDER_TOP}>
          <Text size="11px" c="dimmed">
            {t.kanbanMoveToLabel}:
          </Text>
          <NativeSelect
            size="xs"
            aria-label={`${t.kanbanMoveToLabel} ${task.task_number}`}
            value={task.status}
            disabled={busy}
            onChange={(e) => onMove(e.currentTarget.value)}
            data-testid={`tenant-kanban-move-${task.id}`}
            data={statusOptions}
          />
        </Group>
      )}
    </Paper>
  );
}
