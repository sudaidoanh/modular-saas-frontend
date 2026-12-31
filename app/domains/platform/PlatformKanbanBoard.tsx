import { useState } from "react";
import { Badge, Box, Group, Paper, Stack, Text } from "@mantine/core";
import {
  SUPPORT_STATUS_DOT_COLOR,
  TICKET_STATUS_LABEL_KEY,
  TICKET_STATUSES,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PlatformKanbanResponse, SupportTicket } from "~/core/schemas";
import { PlatformKanbanCard } from "./PlatformKanbanCard";

interface PlatformKanbanBoardProps {
  board: PlatformKanbanResponse | null;
  statusOptions: { value: string; label: string }[];
  busy: boolean;
  onOpenTicket: (ticketId: string) => void;
  onMoveTicket: (ticket: SupportTicket, nextStatus: string) => void;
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

export function PlatformKanbanBoard({
  board,
  statusOptions,
  busy,
  onOpenTicket,
  onMoveTicket,
}: PlatformKanbanBoardProps) {
  const { t } = useLocale();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);

  const labelStatus = (s: string) =>
    t[TICKET_STATUS_LABEL_KEY[s as keyof typeof TICKET_STATUS_LABEL_KEY]] ?? s;

  function handleDrop(targetStatus: string, e: React.DragEvent) {
    e.preventDefault();
    if (busy) return;
    const id = e.dataTransfer?.getData("text/plain") || draggedId;
    setDragOverStatus(null);
    setDraggedId(null);
    if (!id || !board) return;
    const ticket = board.tickets.find((item) => item.id === id);
    if (ticket) onMoveTicket(ticket, targetStatus);
  }

  return (
    <Box style={BOARD_SX} data-testid="platform-kanban-board">
      {TICKET_STATUSES.map((status) => {
        const laneTickets = board?.columns[status] ?? [];
        const count = board?.column_counts[status] ?? laneTickets.length;
        const isDropTarget = dragOverStatus === status;
        return (
          <Paper
            key={status}
            withBorder
            radius="md"
            p="sm"
            data-testid={`kanban-lane-${status}`}
            data-drop-active={isDropTarget ? "true" : "false"}
            style={isDropTarget ? LANE_DROP : LANE_BASE}
            onDragOver={(e) => {
              if (busy) return;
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
                    backgroundColor: SUPPORT_STATUS_DOT_COLOR[status] ?? "#64748b",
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
                data-testid={`kanban-count-${status}`}
              >
                {count}
              </Badge>
            </Group>
            <Stack gap="xs">
              {laneTickets.length === 0 ? (
                <Paper withBorder radius="sm" p="md" style={{ borderStyle: "dashed" }}>
                  <Text size="xs" c="dimmed" ta="center">
                    {t.kanbanEmptyLane}
                  </Text>
                </Paper>
              ) : (
                laneTickets.map((ticket) => (
                  <PlatformKanbanCard
                    key={ticket.id}
                    ticket={ticket}
                    statusOptions={statusOptions}
                    busy={busy}
                    isDragging={draggedId === ticket.id}
                    onDragStart={(e) => {
                      setDraggedId(ticket.id);
                      e.dataTransfer?.setData("text/plain", ticket.id);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverStatus(null);
                    }}
                    onOpen={() => onOpenTicket(ticket.id)}
                    onMove={(next) => onMoveTicket(ticket, next)}
                  />
                ))
              )}
            </Stack>
          </Paper>
        );
      })}
    </Box>
  );
}
