import { Badge, Box, Group, Paper, Stack, Text, UnstyledButton } from "@mantine/core";
import {
  SUPPORT_STATUS_DOT_COLOR,
  TICKET_PRIORITY_LABEL_KEY,
  TICKET_STATUS_LABEL_KEY,
  TICKET_STATUSES,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { SupportTicket } from "~/core/schemas";

interface TenantSupportKanbanBoardProps {
  tickets: SupportTicket[];
  activeTicketId: string | null;
  onSelectTicket: (ticketId: string) => void;
}

const PRI: Record<string, string> = { low: "gray", medium: "blue", high: "orange", urgent: "red" };
const BOARD_SX = {
  display: "flex",
  gap: 14,
  overflowX: "auto",
  alignItems: "flex-start",
  paddingBottom: 8,
} as const;
const LANE_SX = {
  minWidth: 260,
  maxWidth: 296,
  flexShrink: 0,
  backgroundColor: "var(--mantine-color-default-hover)",
} as const;
const ACTIVE_CARD_SX = {
  borderColor: "var(--mantine-color-teal-5)",
  backgroundColor: "var(--mantine-color-teal-light)",
} as const;

export function TenantSupportKanbanBoard({
  tickets,
  activeTicketId,
  onSelectTicket,
}: TenantSupportKanbanBoardProps) {
  const { t } = useLocale();
  const labelStatus = (s: string) =>
    t[TICKET_STATUS_LABEL_KEY[s as keyof typeof TICKET_STATUS_LABEL_KEY]] ?? s;
  const labelPriority = (p: string) =>
    t[TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY]] ?? p;

  const grouped = new Map<string, SupportTicket[]>();
  for (const s of TICKET_STATUSES) grouped.set(s, []);
  for (const ticket of tickets) {
    const list = grouped.get(ticket.status) ?? [];
    list.push(ticket);
    grouped.set(ticket.status, list);
  }

  return (
    <Box style={BOARD_SX} data-testid="tenant-support-kanban-board">
      {TICKET_STATUSES.map((status) => {
        const laneTickets = grouped.get(status) ?? [];
        return (
          <Paper
            key={status}
            withBorder
            radius="md"
            p="sm"
            style={LANE_SX}
            data-testid={`tenant-support-lane-${status}`}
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
                data-testid={`tenant-support-count-${status}`}
              >
                {laneTickets.length}
              </Badge>
            </Group>

            <Stack gap="xs">
              {laneTickets.length === 0 ? (
                <Paper withBorder radius="sm" p="sm" style={{ borderStyle: "dashed" }}>
                  <Text size="xs" c="dimmed" ta="center">
                    {t.kanbanEmptyLane}
                  </Text>
                </Paper>
              ) : (
                laneTickets.map((ticket) => (
                  <Paper
                    key={ticket.id}
                    withBorder
                    radius="md"
                    p="sm"
                    shadow="xs"
                    style={activeTicketId === ticket.id ? ACTIVE_CARD_SX : undefined}
                    data-testid={`tenant-support-kanban-card-${ticket.id}`}
                  >
                    <UnstyledButton
                      type="button"
                      w="100%"
                      onClick={() => onSelectTicket(ticket.id)}
                      data-testid={`tenant-ticket-item-${ticket.id}`}
                    >
                      <Group justify="space-between" gap="xs">
                        <Text ff="monospace" size="11px" fw={700} c="teal">
                          {ticket.ticket_number}
                        </Text>
                        <Badge
                          variant="light"
                          radius="sm"
                          size="xs"
                          color={PRI[ticket.priority] ?? "gray"}
                        >
                          {labelPriority(ticket.priority)}
                        </Badge>
                      </Group>
                      <Text size="xs" fw={600} lineClamp={2} mt={4} className="hover:underline">
                        {ticket.subject}
                      </Text>
                      <Group justify="space-between" gap="xs" mt={6}>
                        <Badge size="xs" variant="outline" color="gray" ff="monospace">
                          {ticket.module_code}
                        </Badge>
                        <Text size="11px" c="dimmed">
                          {ticket.assignee_name || t.supportUnassigned}
                        </Text>
                      </Group>
                    </UnstyledButton>
                  </Paper>
                ))
              )}
            </Stack>
          </Paper>
        );
      })}
    </Box>
  );
}
