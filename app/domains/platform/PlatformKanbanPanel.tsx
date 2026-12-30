import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Drawer,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { Kanban, RefreshCw, Search } from "lucide-react";
import { isConflictError, platformSupportApi } from "~/core/api/domainApis";
import {
  TICKET_PRIORITIES,
  TICKET_PRIORITY_LABEL_KEY,
  TICKET_STATUS_LABEL_KEY,
  TICKET_STATUSES,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  NotificationEvent,
  PlatformKanbanResponse,
  SupportTicket,
  SupportTicketDetail,
} from "~/core/schemas";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import { PlatformTicketDetailPanel } from "./PlatformTicketDetailPanel";

interface PlatformKanbanPanelProps {
  token: string;
  lastNotification?: NotificationEvent | null;
}
const PRIO_COLOR = { low: "gray", medium: "blue", high: "orange", urgent: "red" } as const;
const prioColor = (p: string) => PRIO_COLOR[p as keyof typeof PRIO_COLOR] ?? "gray";
const LANE_BG = { backgroundColor: "var(--mantine-color-default-hover)" } as const;
const BORDER_TOP = { borderTop: "1px solid var(--mantine-color-default-border)" } as const;
const CTRL_SX = { flex: 1, justifyContent: "flex-end" } as const;

export function PlatformKanbanPanel({ token, lastNotification }: PlatformKanbanPanelProps) {
  const { t } = useLocale();
  const [board, setBoard] = useState<PlatformKanbanResponse | null>(null);
  const [priorityFilter, setPriorityFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDetail, setSelectedDetail] = useState<SupportTicketDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [staleConflict, setStaleConflict] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const lastNotifRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);

  const labelStatus = (s: string) =>
    t[TICKET_STATUS_LABEL_KEY[s as keyof typeof TICKET_STATUS_LABEL_KEY]] ?? s;
  const labelPriority = (p: string) =>
    t[TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY]] ?? p;
  const statusOptions = TICKET_STATUSES.map((s) => ({ value: s, label: labelStatus(s) }));
  const priorityOptions = [
    { value: "", label: t.kanbanAllPriorities },
    ...TICKET_PRIORITIES.map((p) => ({ value: p, label: labelPriority(p) })),
  ];

  const loadBoard = useCallback(async () => {
    setError("");
    try {
      const q = searchQuery.trim() || undefined;
      const priority = priorityFilter || undefined;
      setBoard(await platformSupportApi.getKanban(token, { priority, q }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load Kanban board");
    }
  }, [token, priorityFilter, searchQuery]);

  const reloadDetail = useCallback(
    async (ticketId: string) => {
      try {
        setStaleConflict(false);
        setSelectedDetail(await platformSupportApi.getTicketDetail(token, ticketId));
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load ticket detail");
      }
    },
    [token]
  );

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    selectedIdRef.current = selectedDetail?.ticket.id ?? null;
  }, [selectedDetail?.ticket.id]);

  useEffect(() => {
    if (!lastNotification || lastNotification.id === lastNotifRef.current) return;
    lastNotifRef.current = lastNotification.id;
    if (lastNotification.event_type?.startsWith("support.")) {
      void loadBoard();
      if (selectedIdRef.current) void reloadDetail(selectedIdRef.current);
    }
  }, [lastNotification, loadBoard, reloadDetail]);

  async function runMutation(fn: () => Promise<void>, fallback: string, handleConflict = true) {
    setBusy(true);
    setError("");
    setMsg("");
    if (handleConflict) setStaleConflict(false);
    try {
      await fn();
      return true;
    } catch (err: unknown) {
      if (handleConflict && isConflictError(err)) setStaleConflict(true);
      else setError(err instanceof Error ? err.message : fallback);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function updateTicket(
    ticket: { id: string; ticket_number: string },
    payload: Parameters<typeof platformSupportApi.updateTicket>[2],
    fallback: string
  ) {
    await runMutation(async () => {
      await platformSupportApi.updateTicket(token, ticket.id, payload);
      setMsg(`${ticket.ticket_number}: ${t.kanbanTicketUpdatedSuccess}`);
      await loadBoard();
      if (selectedIdRef.current === ticket.id) await reloadDetail(ticket.id);
    }, fallback);
  }

  function handleMove(ticket: SupportTicket, next: string) {
    if (next === ticket.status) return;
    void updateTicket(ticket, { status: next, version_lock: ticket.version_lock }, "Move failed");
  }

  async function handleReplyDetail(body: string): Promise<boolean> {
    if (!selectedDetail) return false;
    const { id } = selectedDetail.ticket;
    return runMutation(
      async () => {
        await platformSupportApi.replyTicket(token, id, body);
        await reloadDetail(id);
      },
      "Failed to send reply",
      false
    );
  }

  const closeDrawer = () => {
    setSelectedDetail(null);
    setStaleConflict(false);
  };
  const reloadBoth = async () => {
    setStaleConflict(false);
    await (selectedDetail
      ? Promise.all([loadBoard(), reloadDetail(selectedDetail.ticket.id)])
      : loadBoard());
  };
  const feedbackAlert =
    msg || error ? (
      <Alert color={error ? "red" : "teal"} variant="light" py="xs" fz="xs">
        {error || msg}
      </Alert>
    ) : null;

  function renderLane(status: (typeof TICKET_STATUSES)[number]) {
    const laneTickets = board?.columns[status] ?? [];
    const count = board?.column_counts[status] ?? laneTickets.length;
    return (
      <Paper key={status} withBorder p="sm" data-testid={`kanban-lane-${status}`} style={LANE_BG}>
        <Group justify="space-between" mb="xs">
          <Text size="xs" fw={700} tt="uppercase" c="dimmed">
            {labelStatus(status)}
          </Text>
          <Badge variant="default" size="sm" ff="monospace" data-testid={`kanban-count-${status}`}>
            {count}
          </Badge>
        </Group>
        <Stack gap="xs">
          {laneTickets.length === 0 ? (
            <Paper withBorder p="md" style={{ borderStyle: "dashed" }}>
              <Text size="xs" c="dimmed" ta="center">
                {t.kanbanEmptyLane}
              </Text>
            </Paper>
          ) : (
            laneTickets.map((ticket) => (
              <Paper key={ticket.id} withBorder p="sm" data-testid={`kanban-ticket-${ticket.id}`}>
                <UnstyledButton
                  type="button"
                  w="100%"
                  onClick={() => void reloadDetail(ticket.id)}
                  data-testid={`kanban-open-${ticket.id}`}
                >
                  <Group justify="space-between" gap="xs">
                    <Text size="xs" ff="monospace" fw={700} c="teal">
                      {ticket.ticket_number}
                    </Text>
                    <Badge size="xs" variant="light" color={prioColor(ticket.priority)}>
                      {labelPriority(ticket.priority)}
                    </Badge>
                  </Group>
                  <Text size="xs" fw={600} mt={4} className="hover:underline">
                    {ticket.subject}
                  </Text>
                  <Text size="11px" ff="monospace" c="dimmed" mt={2}>
                    {ticket.company_name} · {ticket.assignee_name || t.supportUnassigned} · v
                    {ticket.version_lock}
                  </Text>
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
                    onChange={(e) => handleMove(ticket, e.currentTarget.value)}
                    data-testid={`kanban-move-${ticket.id}`}
                    data={statusOptions}
                  />
                </Group>
              </Paper>
            ))
          )}
        </Stack>
      </Paper>
    );
  }

  return (
    <Stack gap="md" data-testid="platform-kanban-panel">
      <Paper withBorder p="md">
        <Group justify="space-between" align="center" gap="md" wrap="wrap">
          <Group align="flex-start" gap="xs" wrap="nowrap">
            <Kanban className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" aria-hidden="true" />
            <div>
              <Title order={2} size="h5">
                {t.kanbanTitle}
              </Title>
              <Text size="xs" c="dimmed">
                {t.kanbanSubtitle}
              </Text>
            </div>
          </Group>
          <Group gap="xs" wrap="wrap" style={CTRL_SX}>
            <TextInput
              flex={1}
              miw={{ base: "100%", sm: 300 }}
              size="xs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.currentTarget.value)}
              placeholder={t.kanbanSearchPlaceholder}
              data-testid="kanban-search-input"
              leftSection={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
            />
            <NativeSelect
              size="xs"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.currentTarget.value)}
              data-testid="kanban-priority-filter"
              data={priorityOptions}
            />
            <Button
              type="button"
              variant="default"
              size="xs"
              onClick={() => void loadBoard()}
              leftSection={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.refresh}
            </Button>
          </Group>
        </Group>
      </Paper>

      {staleConflict && !selectedDetail && (
        <StaleVersionBanner onReload={reloadBoth} reloading={busy} />
      )}
      {!selectedDetail && feedbackAlert}
      <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="sm">
        {TICKET_STATUSES.map(renderLane)}
      </SimpleGrid>
      <Drawer
        opened={Boolean(selectedDetail)}
        onClose={closeDrawer}
        position="right"
        size="lg"
        withCloseButton={false}
        aria-label={selectedDetail?.ticket.subject ?? t.kanbanTitle}
      >
        <Stack gap="sm">
          {feedbackAlert}
          {selectedDetail && (
            <PlatformTicketDetailPanel
              detail={selectedDetail}
              assignees={board?.assignees ?? []}
              busy={busy}
              staleConflict={staleConflict}
              onClose={closeDrawer}
              onReload={reloadBoth}
              onSave={(p) => updateTicket(selectedDetail.ticket, p, "Failed to update ticket")}
              onReply={handleReplyDetail}
            />
          )}
        </Stack>
      </Drawer>
    </Stack>
  );
}
