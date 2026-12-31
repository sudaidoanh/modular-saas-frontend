import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Button,
  Drawer,
  Group,
  NativeSelect,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  Title,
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
import { PlatformKanbanBoard } from "./PlatformKanbanBoard";
import { PlatformKanbanTable } from "./PlatformKanbanTable";
import { PlatformTicketDetailPanel } from "./PlatformTicketDetailPanel";

interface PlatformKanbanPanelProps {
  token: string;
  lastNotification?: NotificationEvent | null;
}

export function PlatformKanbanPanel({ token, lastNotification }: PlatformKanbanPanelProps) {
  const { t } = useLocale();
  const [board, setBoard] = useState<PlatformKanbanResponse | null>(null);
  const [viewMode, setViewMode] = useState<"board" | "table">("board");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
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
  const assigneeOptions = [
    { value: "", label: t.kanbanAllAssignees },
    ...(board?.assignees ?? []).map((a) => ({ value: a.user_id, label: a.full_name })),
  ];

  const loadBoard = useCallback(async () => {
    setError("");
    try {
      setBoard(
        await platformSupportApi.getKanban(token, {
          priority: priorityFilter || undefined,
          assignee_user_id: assigneeFilter || undefined,
          q: searchQuery.trim() || undefined,
        })
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load Kanban board");
    }
  }, [token, priorityFilter, assigneeFilter, searchQuery]);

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

  return (
    <Stack gap="md" data-testid="platform-kanban-panel">
      <Paper withBorder radius="md" p="md">
        <Stack gap="sm">
          <Group justify="space-between" align="center" gap="md" wrap="wrap">
            <Group align="flex-start" gap="xs" wrap="nowrap">
              <Kanban className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" aria-hidden="true" />
              <div>
                <Title order={2} size="h5">
                  {t.kanbanTitle}
                </Title>
                <Text size="xs" c="dimmed">
                  {t.kanbanSubtitle} · {t.kanbanDragHint}
                </Text>
              </div>
            </Group>
            <Group gap="xs" wrap="wrap">
              <SegmentedControl
                size="xs"
                value={viewMode}
                onChange={(val) => setViewMode(val as "board" | "table")}
                data-testid="platform-kanban-view-switch"
                data={[
                  { value: "board", label: t.kanbanViewBoard },
                  { value: "table", label: t.kanbanViewTable },
                ]}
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
          <Group gap="xs" wrap="wrap">
            <TextInput
              flex={1}
              miw={{ base: "100%", sm: 240 }}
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
            <NativeSelect
              size="xs"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.currentTarget.value)}
              data-testid="kanban-assignee-filter"
              data={assigneeOptions}
            />
          </Group>
        </Stack>
      </Paper>

      {staleConflict && !selectedDetail && (
        <StaleVersionBanner onReload={reloadBoth} reloading={busy} />
      )}
      {!selectedDetail && feedbackAlert}

      {viewMode === "board" ? (
        <PlatformKanbanBoard
          board={board}
          statusOptions={statusOptions}
          busy={busy}
          onOpenTicket={(id) => void reloadDetail(id)}
          onMoveTicket={handleMove}
        />
      ) : (
        <PlatformKanbanTable
          tickets={board?.tickets ?? []}
          statusOptions={statusOptions}
          busy={busy}
          onOpenTicket={(id) => void reloadDetail(id)}
          onMoveTicket={handleMove}
        />
      )}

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
