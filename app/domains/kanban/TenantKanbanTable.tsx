import { Badge, Button, Group, Paper, Table, Text } from "@mantine/core";
import { MessageSquare } from "lucide-react";
import { TICKET_PRIORITY_LABEL_KEY } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TenantKanbanTask } from "~/core/schemas";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";
import { isTaskOverdue } from "./TenantKanbanCard";

interface TenantKanbanTableProps {
  tasks: TenantKanbanTask[];
  onOpenTask: (taskId: string) => void;
}

const PRIO_COLOR = { low: "gray", medium: "blue", high: "orange", urgent: "red" } as const;
const prioColor = (p: string) => PRIO_COLOR[p as keyof typeof PRIO_COLOR] ?? "gray";

export function TenantKanbanTable({ tasks, onOpenTask }: TenantKanbanTableProps) {
  const { locale, t } = useLocale();
  const labelPriority = (p: string) =>
    t[TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY]] ?? p;

  if (tasks.length === 0) {
    return (
      <Paper withBorder radius="md" p="lg" data-testid="tenant-kanban-table">
        <Text size="xs" c="dimmed" ta="center">
          {t.kanbanEmptyTable}
        </Text>
      </Paper>
    );
  }

  return (
    <Paper withBorder radius="md" p="xs" data-testid="tenant-kanban-table">
      <Table.ScrollContainer minWidth={920}>
        <Table striped highlightOnHover verticalSpacing="xs" fz="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t.kanbanColTask}</Table.Th>
              <Table.Th>{t.colTitle}</Table.Th>
              <Table.Th>{t.colStatus}</Table.Th>
              <Table.Th>{t.kanbanColPriority}</Table.Th>
              <Table.Th>{t.kanbanColAssignee}</Table.Th>
              <Table.Th>{t.colBranch}</Table.Th>
              <Table.Th>{t.kanbanColDueDate}</Table.Th>
              <Table.Th>{t.kanbanColTags}</Table.Th>
              <Table.Th>{t.kanbanColComments}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {tasks.map((task) => {
              const overdue = isTaskOverdue(task);
              return (
                <Table.Tr key={task.id} data-testid={`tenant-table-row-${task.id}`}>
                  <Table.Td>
                    <Text size="xs" ff="monospace" fw={700} c="teal">
                      {task.task_number}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Button
                      type="button"
                      variant="subtle"
                      size="compact-xs"
                      px={0}
                      onClick={() => onOpenTask(task.id)}
                      data-testid={`tenant-table-open-${task.id}`}
                    >
                      <Text size="xs" fw={600} lineClamp={1}>
                        {task.title}
                      </Text>
                    </Button>
                  </Table.Td>
                  <Table.Td>
                    <StatusBadge value={task.status} size="xs" />
                  </Table.Td>
                  <Table.Td>
                    <Badge size="xs" variant="light" color={prioColor(task.priority)}>
                      {labelPriority(task.priority)}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" c={task.assignee_name ? undefined : "dimmed"}>
                      {task.assignee_name || t.supportUnassigned}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" c={task.branch_name ? undefined : "dimmed"}>
                      {task.branch_name || t.kanbanNoBranch}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    {task.due_date ? (
                      <Badge size="xs" variant="light" color={overdue ? "red" : "gray"}>
                        {formatLocalizedDateTime(task.due_date, locale, false)}
                      </Badge>
                    ) : (
                      <Text size="xs" c="dimmed">
                        —
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    {task.tags.length === 0 ? (
                      <Text size="xs" c="dimmed">
                        —
                      </Text>
                    ) : (
                      <Group gap={4} wrap="wrap">
                        {task.tags.map((tag) => (
                          <Badge key={tag} size="xs" variant="light" color="teal">
                            {tag}
                          </Badge>
                        ))}
                      </Group>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Group gap={4} wrap="nowrap">
                      <MessageSquare className="h-3 w-3 text-stone-400" aria-hidden="true" />
                      <Text size="xs" ff="monospace">
                        {task.comment_count}
                      </Text>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  );
}
