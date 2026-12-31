import { useState } from "react";
import { Badge, Box, Button, Group, Paper, Stack, Text, TextInput } from "@mantine/core";
import {
  KANBAN_STATUS_DOT_COLOR,
  KANBAN_TASK_STATUS_LABEL_KEY,
  KANBAN_TASK_STATUSES,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TenantKanbanBoard as TenantKanbanBoardData, TenantKanbanTask } from "~/core/schemas";
import { TenantKanbanCard } from "./TenantKanbanCard";

interface TenantKanbanBoardProps {
  board: TenantKanbanBoardData | null;
  allTasks: TenantKanbanTask[];
  statusOptions: { value: string; label: string }[];
  readOnly: boolean;
  busy: boolean;
  onOpenTask: (taskId: string) => void;
  onMoveTask: (task: TenantKanbanTask, nextStatus: string) => void;
  onQuickCreate: (title: string, status: string) => Promise<boolean>;
}

const BOARD_SX = {
  display: "flex",
  gap: 14,
  overflowX: "auto",
  alignItems: "flex-start",
  paddingBottom: 8,
} as const;
const LANE_BASE = {
  minWidth: 284,
  maxWidth: 312,
  flexShrink: 0,
  backgroundColor: "var(--mantine-color-default-hover)",
  transition: "border-color 120ms ease, background-color 120ms ease",
} as const;
const LANE_DROP = {
  ...LANE_BASE,
  borderColor: "var(--mantine-color-teal-5)",
  borderStyle: "dashed",
  backgroundColor: "var(--mantine-color-teal-light)",
} as const;

export function TenantKanbanBoard({
  board,
  allTasks,
  statusOptions,
  readOnly,
  busy,
  onOpenTask,
  onMoveTask,
  onQuickCreate,
}: TenantKanbanBoardProps) {
  const { t } = useLocale();
  const [quickAddStatus, setQuickAddStatus] = useState<string | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);

  const labelStatus = (s: string) =>
    t[KANBAN_TASK_STATUS_LABEL_KEY[s as keyof typeof KANBAN_TASK_STATUS_LABEL_KEY]] ?? s;

  function handleDrop(targetStatus: string, e: React.DragEvent) {
    e.preventDefault();
    if (readOnly || busy) return;
    const id = e.dataTransfer?.getData("text/plain") || draggedId;
    setDragOverStatus(null);
    setDraggedId(null);
    if (!id) return;
    const task = allTasks.find((item) => item.id === id);
    if (task) onMoveTask(task, targetStatus);
  }

  async function submitQuickAdd(status: string) {
    const clean = quickAddTitle.trim();
    if (!clean) return;
    if (await onQuickCreate(clean, status)) {
      setQuickAddTitle("");
      setQuickAddStatus(null);
    }
  }

  return (
    <Box style={BOARD_SX} data-testid="tenant-kanban-board">
      {KANBAN_TASK_STATUSES.map((status) => {
        const laneTasks = board?.columns[status] ?? [];
        const count = board?.column_counts[status] ?? laneTasks.length;
        const isDropTarget = dragOverStatus === status;
        return (
          <Paper
            key={status}
            withBorder
            radius="md"
            p="sm"
            data-testid={`tenant-kanban-lane-${status}`}
            data-drop-active={isDropTarget ? "true" : "false"}
            style={isDropTarget ? LANE_DROP : LANE_BASE}
            onDragOver={(e) => {
              if (readOnly || busy) return;
              e.preventDefault();
              if (dragOverStatus !== status) setDragOverStatus(status);
            }}
            onDragLeave={(e) => {
              if (
                dragOverStatus === status &&
                !e.currentTarget.contains(e.relatedTarget as Node | null)
              ) {
                setDragOverStatus(null);
              }
            }}
            onDrop={(e) => handleDrop(status, e)}
          >
            <Group justify="space-between" mb="xs">
              <Group gap={6} wrap="nowrap">
                <span
                  aria-hidden="true"
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    backgroundColor: KANBAN_STATUS_DOT_COLOR[status] ?? "#64748b",
                    display: "inline-block",
                  }}
                />
                <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                  {labelStatus(status)}
                </Text>
              </Group>
              <Badge
                variant="default"
                size="sm"
                ff="monospace"
                data-testid={`tenant-kanban-count-${status}`}
              >
                {count}
              </Badge>
            </Group>
            <Stack gap="xs">
              {laneTasks.map((task) => (
                <TenantKanbanCard
                  key={task.id}
                  task={task}
                  statusOptions={statusOptions}
                  readOnly={readOnly}
                  busy={busy}
                  isDragging={draggedId === task.id}
                  onDragStart={(e) => {
                    setDraggedId(task.id);
                    e.dataTransfer?.setData("text/plain", task.id);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverStatus(null);
                  }}
                  onOpen={() => onOpenTask(task.id)}
                  onMove={(next) => onMoveTask(task, next)}
                />
              ))}
              {!readOnly &&
                (quickAddStatus === status ? (
                  <TextInput
                    size="xs"
                    autoFocus
                    disabled={busy}
                    value={quickAddTitle}
                    onChange={(e) => setQuickAddTitle(e.currentTarget.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void submitQuickAdd(status);
                      } else if (e.key === "Escape") {
                        setQuickAddStatus(null);
                        setQuickAddTitle("");
                      }
                    }}
                    placeholder={t.kanbanQuickAddPlaceholder}
                    data-testid={`lane-quick-add-input-${status}`}
                  />
                ) : (
                  <Button
                    type="button"
                    variant="subtle"
                    color="gray"
                    size="xs"
                    fullWidth
                    justify="flex-start"
                    onClick={() => {
                      setQuickAddStatus(status);
                      setQuickAddTitle("");
                    }}
                    data-testid={`lane-quick-add-btn-${status}`}
                  >
                    {t.kanbanNewCardBtn}
                  </Button>
                ))}
            </Stack>
          </Paper>
        );
      })}
    </Box>
  );
}
