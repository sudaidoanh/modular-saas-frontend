import { Badge, Button, Group, NativeSelect, Paper, Table, Text } from "@mantine/core";
import { TICKET_PRIORITY_LABEL_KEY } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { SupportTicket } from "~/core/schemas";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface PlatformKanbanTableProps {
  tickets: SupportTicket[];
  statusOptions: { value: string; label: string }[];
  busy: boolean;
  onOpenTicket: (ticketId: string) => void;
  onMoveTicket: (ticket: SupportTicket, nextStatus: string) => void;
}

const PRIO_COLOR = { low: "gray", medium: "blue", high: "orange", urgent: "red" } as const;
const prioColor = (p: string) => PRIO_COLOR[p as keyof typeof PRIO_COLOR] ?? "gray";

export function PlatformKanbanTable({
  tickets,
  statusOptions,
  busy,
  onOpenTicket,
  onMoveTicket,
}: PlatformKanbanTableProps) {
  const { locale, t } = useLocale();
  const labelPriority = (p: string) =>
    t[TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY]] ?? p;

  if (tickets.length === 0) {
    return (
      <Paper withBorder p="lg" data-testid="platform-kanban-table">
        <Text size="xs" c="dimmed" ta="center">
          {t.kanbanTicketTableEmpty}
        </Text>
      </Paper>
    );
  }

  return (
    <Paper withBorder radius="md" p="xs" data-testid="platform-kanban-table">
      <Table.ScrollContainer minWidth={840}>
        <Table striped highlightOnHover verticalSpacing="xs" fz="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t.kanbanColTicket}</Table.Th>
              <Table.Th>{t.colSubject}</Table.Th>
              <Table.Th>{t.kanbanColCompany}</Table.Th>
              <Table.Th>{t.colStatus}</Table.Th>
              <Table.Th>{t.kanbanColPriority}</Table.Th>
              <Table.Th>{t.kanbanColAssignee}</Table.Th>
              <Table.Th>{t.colUpdatedAt}</Table.Th>
              <Table.Th>{t.colActions}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {tickets.map((ticket) => (
              <Table.Tr key={ticket.id} data-testid={`platform-table-row-${ticket.id}`}>
                <Table.Td>
                  <Text size="xs" ff="monospace" fw={700} c="teal">
                    {ticket.ticket_number}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Button
                    type="button"
                    variant="subtle"
                    size="compact-xs"
                    px={0}
                    onClick={() => onOpenTicket(ticket.id)}
                    data-testid={`kanban-open-${ticket.id}`}
                  >
                    <Text size="xs" fw={600} lineClamp={1}>
                      {ticket.subject}
                    </Text>
                  </Button>
                </Table.Td>
                <Table.Td>
                  <Text size="xs" ff="monospace">
                    {ticket.company_name}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <StatusBadge value={ticket.status} size="xs" />
                </Table.Td>
                <Table.Td>
                  <Badge size="xs" variant="light" color={prioColor(ticket.priority)}>
                    {labelPriority(ticket.priority)}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <Text size="xs" c={ticket.assignee_name ? undefined : "dimmed"}>
                    {ticket.assignee_name || t.supportUnassigned}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Text size="11px" ff="monospace" c="dimmed">
                    {formatLocalizedDateTime(ticket.updated_at ?? ticket.created_at, locale)}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Group gap="xs" wrap="nowrap">
                    <NativeSelect
                      size="xs"
                      aria-label={`${t.kanbanMoveToLabel} ${ticket.ticket_number}`}
                      value={ticket.status}
                      disabled={busy}
                      onChange={(e) => onMoveTicket(ticket, e.currentTarget.value)}
                      data-testid={`kanban-move-${ticket.id}`}
                      data={statusOptions}
                    />
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  );
}
