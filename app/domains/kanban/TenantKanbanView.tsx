import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import {
  Alert,
  Button,
  Group,
  NativeSelect,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { Kanban, Plus, RefreshCw, Search } from "lucide-react";
import { generateIdempotencyKey, isConflictError, tenantKanbanApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  KANBAN_TASK_STATUS_LABEL_KEY,
  KANBAN_TASK_STATUSES,
  PHASE4C_ROLES,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_LABEL_KEY,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  TenantKanbanBoard as TenantKanbanBoardData,
  TenantKanbanTask,
  TenantKanbanTaskDetail,
} from "~/core/schemas";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { TenantKanbanBoard } from "./TenantKanbanBoard";
import { TenantKanbanCreateModal } from "./TenantKanbanCreateModal";
import { TenantKanbanDrawer } from "./TenantKanbanDrawer";
import { TenantKanbanTable } from "./TenantKanbanTable";

export function TenantKanbanView() {
  const { dashboard, lastNotification } = useOutletContext<AdminOutletContext>();
  const { token } = useAuth();
  const { t } = useLocale();
  const isReadOnly = Boolean(
    dashboard.actor.is_temp_maintenance || dashboard.actor.role === PHASE4C_ROLES.MAINTENANCE_TECH
  );

  const [board, setBoard] = useState<TenantKanbanBoardData | null>(null);
  const [viewMode, setViewMode] = useState<"board" | "table">("board");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [selectedDetail, setSelectedDetail] = useState<TenantKanbanTaskDetail | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [staleConflict, setStaleConflict] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const lastNotifRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const createIdemRef = useRef<{ sig: string; key: string } | null>(null);

  const labelStatus = (s: string) =>
    t[KANBAN_TASK_STATUS_LABEL_KEY[s as keyof typeof KANBAN_TASK_STATUS_LABEL_KEY]] ?? s;
  const labelPriority = (p: string) =>
    t[TICKET_PRIORITY_LABEL_KEY[p as keyof typeof TICKET_PRIORITY_LABEL_KEY]] ?? p;
  const statusOptions = KANBAN_TASK_STATUSES.map((s) => ({ value: s, label: labelStatus(s) }));

  const allTasks = useMemo(() => {
    if (!board) return [];
    const list: TenantKanbanTask[] = [];
    for (const s of KANBAN_TASK_STATUSES) list.push(...(board.columns[s] ?? []));
    return list;
  }, [board]);

  const loadBoard = useCallback(async () => {
    if (!token) return;
    setError("");
    try {
      setBoard(
        await tenantKanbanApi.getBoard(token, {
          priority: priorityFilter || undefined,
          assignee_user_id: assigneeFilter || undefined,
          branch_id: branchFilter || undefined,
          q: searchQuery.trim() || undefined,
        })
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load task board");
    }
  }, [token, priorityFilter, assigneeFilter, branchFilter, searchQuery]);

  const reloadDetail = useCallback(
    async (taskId: string) => {
      if (!token) return;
      try {
        setStaleConflict(false);
        setSelectedDetail(await tenantKanbanApi.getTaskDetail(token, taskId));
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load task detail");
      }
    },
    [token]
  );

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    selectedIdRef.current = selectedDetail?.task.id ?? null;
  }, [selectedDetail?.task.id]);

  useEffect(() => {
    if (!lastNotification || lastNotification.id === lastNotifRef.current) return;
    lastNotifRef.current = lastNotification.id;
    if (lastNotification.event_type?.startsWith("kanban.")) {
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

  async function handleCreateTask(payload: Parameters<typeof tenantKanbanApi.createTask>[1]) {
    if (!token || isReadOnly) return false;
    const sig = JSON.stringify(payload);
    const idemKey =
      createIdemRef.current?.sig === sig
        ? createIdemRef.current.key
        : generateIdempotencyKey("kanban-task");
    createIdemRef.current = { sig, key: idemKey };
    return runMutation(
      async () => {
        const created = await tenantKanbanApi.createTask(token, payload, idemKey);
        createIdemRef.current = null;
        setMsg(`${created.task_number}: ${t.kanbanTaskCreatedSuccess}`);
        await loadBoard();
      },
      "Failed to create task",
      false
    );
  }

  async function handleUpdateTask(
    task: { id: string; task_number: string },
    payload: Parameters<typeof tenantKanbanApi.updateTask>[2]
  ) {
    if (!token || isReadOnly) return;
    await runMutation(async () => {
      await tenantKanbanApi.updateTask(token, task.id, payload);
      setMsg(`${task.task_number}: ${t.kanbanTaskUpdatedSuccess}`);
      await loadBoard();
      if (selectedIdRef.current === task.id) await reloadDetail(task.id);
    }, "Failed to update task");
  }

  function handleMove(task: TenantKanbanTask, nextStatus: string) {
    if (isReadOnly || nextStatus === task.status) return;
    void handleUpdateTask(task, { status: nextStatus, version_lock: task.version_lock });
  }

  async function handleDeleteTask(taskId: string) {
    if (!token || isReadOnly) return;
    await runMutation(
      async () => {
        await tenantKanbanApi.deleteTask(token, taskId);
        setSelectedDetail(null);
        setMsg(t.kanbanTaskDeletedSuccess);
        await loadBoard();
      },
      "Failed to delete task",
      false
    );
  }

  async function handleAddComment(taskId: string, body: string) {
    if (!token || isReadOnly) return false;
    return runMutation(
      async () => {
        await tenantKanbanApi.addComment(token, taskId, body);
        await Promise.all([loadBoard(), reloadDetail(taskId)]);
      },
      "Failed to add comment",
      false
    );
  }

  const reloadBoth = async () => {
    setStaleConflict(false);
    await (selectedDetail
      ? Promise.all([loadBoard(), reloadDetail(selectedDetail.task.id)])
      : loadBoard());
  };

  const feedbackAlert =
    msg || error ? (
      <Alert color={error ? "red" : "teal"} variant="light" py="xs" fz="xs">
        {error || msg}
      </Alert>
    ) : null;

  return (
    <Stack gap="md" data-testid="tenant-kanban-view">
      <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
        <Group align="flex-start" gap="sm" wrap="nowrap">
          <ThemeIcon variant="light" color="teal" size="lg" radius="md">
            <Kanban className="h-5 w-5" aria-hidden="true" />
          </ThemeIcon>
          <div>
            <Title order={1} size="h2">
              {t.kanbanWorkspaceTitle}
            </Title>
            <Text size="xs" c="dimmed" mt={2}>
              {t.kanbanWorkspaceSubtitle}
            </Text>
          </div>
        </Group>
        <Group gap="xs" wrap="wrap">
          <SegmentedControl
            size="xs"
            value={viewMode}
            onChange={(val) => setViewMode(val as "board" | "table")}
            data-testid="tenant-kanban-view-switch"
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
          {!isReadOnly && (
            <Button
              type="button"
              size="xs"
              color="teal"
              onClick={() => setCreateModalOpen(true)}
              data-testid="tenant-kanban-new-task-btn"
              leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.kanbanNewTaskBtn}
            </Button>
          )}
        </Group>
      </Group>

      {isReadOnly && (
        <Alert color="yellow" variant="light" fz="xs" data-testid="tenant-kanban-readonly-notice">
          {t.kanbanReadOnlyNotice}
        </Alert>
      )}

      <Paper withBorder radius="md" p="sm">
        <Group gap="xs" wrap="wrap">
          <TextInput
            flex={1}
            miw={{ base: "100%", sm: 220 }}
            size="xs"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.currentTarget.value)}
            placeholder={t.tenantKanbanSearchPlaceholder}
            data-testid="tenant-kanban-search"
            leftSection={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
          />
          <NativeSelect
            size="xs"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.currentTarget.value)}
            data-testid="tenant-kanban-priority-filter"
            data={[
              { value: "", label: t.kanbanAllPriorities },
              ...TICKET_PRIORITIES.map((p) => ({ value: p, label: labelPriority(p) })),
            ]}
          />
          <NativeSelect
            size="xs"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.currentTarget.value)}
            data-testid="tenant-kanban-assignee-filter"
            data={[
              { value: "", label: t.kanbanAllAssignees },
              ...(board?.assignees ?? []).map((a) => ({ value: a.user_id, label: a.full_name })),
            ]}
          />
          <NativeSelect
            size="xs"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.currentTarget.value)}
            data-testid="tenant-kanban-branch-filter"
            data={[
              { value: "", label: t.kanbanAllBranches },
              ...(board?.branches ?? []).map((b) => ({
                value: b.id,
                label: `${b.name} (${b.code})`,
              })),
            ]}
          />
        </Group>
      </Paper>

      {staleConflict && !selectedDetail && (
        <StaleVersionBanner onReload={reloadBoth} reloading={busy} />
      )}
      {!selectedDetail && feedbackAlert}

      {viewMode === "board" ? (
        <TenantKanbanBoard
          board={board}
          allTasks={allTasks}
          statusOptions={statusOptions}
          readOnly={isReadOnly}
          busy={busy}
          onOpenTask={(id) => void reloadDetail(id)}
          onMoveTask={handleMove}
          onQuickCreate={(title, status) => handleCreateTask({ title, status })}
        />
      ) : (
        <TenantKanbanTable tasks={allTasks} onOpenTask={(id) => void reloadDetail(id)} />
      )}

      <TenantKanbanCreateModal
        opened={createModalOpen}
        assignees={board?.assignees ?? []}
        branches={board?.branches ?? []}
        busy={busy}
        onClose={() => setCreateModalOpen(false)}
        onCreate={handleCreateTask}
      />

      <TenantKanbanDrawer
        detail={selectedDetail}
        assignees={board?.assignees ?? []}
        branches={board?.branches ?? []}
        readOnly={isReadOnly}
        busy={busy}
        staleConflict={staleConflict}
        feedback={feedbackAlert}
        onClose={() => {
          setSelectedDetail(null);
          setStaleConflict(false);
        }}
        onReload={reloadBoth}
        onSave={(payload) =>
          selectedDetail ? handleUpdateTask(selectedDetail.task, payload) : Promise.resolve()
        }
        onDelete={handleDeleteTask}
        onAddComment={handleAddComment}
      />
    </Stack>
  );
}
