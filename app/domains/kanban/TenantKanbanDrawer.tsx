import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Divider,
  Drawer,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { Calendar, Save, Trash2, X } from "lucide-react";
import type { UpdateTenantKanbanTaskPayload } from "~/core/api/domainApis";
import {
  KANBAN_TASK_STATUS_LABEL_KEY,
  KANBAN_TASK_STATUSES,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_LABEL_KEY,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  TenantKanbanAssignee,
  TenantKanbanBranch,
  TenantKanbanTaskDetail,
} from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";
import { TenantKanbanComments } from "./TenantKanbanComments";
import { TenantKanbanTagEditor } from "./TenantKanbanTagEditor";

interface TenantKanbanDrawerProps {
  detail: TenantKanbanTaskDetail | null;
  assignees: TenantKanbanAssignee[];
  branches: TenantKanbanBranch[];
  readOnly: boolean;
  busy: boolean;
  staleConflict: boolean;
  feedback?: React.ReactNode;
  onClose: () => void;
  onReload: () => Promise<void>;
  onSave: (payload: UpdateTenantKanbanTaskPayload) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
  onAddComment: (taskId: string, body: string) => Promise<boolean>;
}

const INIT = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  assigneeId: "",
  branchId: "",
  dueDate: "",
  tags: [] as string[],
};

export function TenantKanbanDrawer(p: TenantKanbanDrawerProps) {
  const { locale, t } = useLocale();
  const task = p.detail?.task ?? null;
  const [form, setForm] = useState(INIT);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const syncedKeyRef = useRef("");
  const setField = <K extends keyof typeof INIT>(k: K, v: (typeof INIT)[K]) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  useEffect(() => {
    if (!task) {
      syncedKeyRef.current = "";
      setConfirmDeleteOpen(false);
      return;
    }
    const key = `${task.id}:${task.version_lock}`;
    if (key === syncedKeyRef.current) return;
    syncedKeyRef.current = key;
    setForm({
      title: task.title,
      description: task.description ?? "",
      status: task.status,
      priority: task.priority,
      assigneeId: task.assignee_user_id ?? "",
      branchId: task.branch_id ?? "",
      dueDate: task.due_date ? task.due_date.slice(0, 10) : "",
      tags: task.tags ?? [],
    });
  }, [task]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!task || p.readOnly) return;
    await p.onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
      assignee_user_id: form.assigneeId || null,
      branch_id: form.branchId || null,
      due_date: form.dueDate || null,
      tags: form.tags,
      version_lock: task.version_lock,
    });
  }

  const selects = [
    [
      "status",
      t.kanbanStatusLabel,
      "drawer-task-status",
      KANBAN_TASK_STATUSES.map((s) => ({ value: s, label: t[KANBAN_TASK_STATUS_LABEL_KEY[s]] })),
    ],
    [
      "priority",
      t.kanbanPriorityLabel,
      "drawer-task-priority",
      TICKET_PRIORITIES.map((pr) => ({ value: pr, label: t[TICKET_PRIORITY_LABEL_KEY[pr]] })),
    ],
    [
      "assigneeId",
      t.kanbanAssigneeLabel,
      "drawer-task-assignee",
      [
        { value: "", label: t.supportUnassigned },
        ...p.assignees.map((a) => ({ value: a.user_id, label: `${a.full_name} (${a.email})` })),
      ],
    ],
    [
      "branchId",
      t.kanbanBranchLabel,
      "drawer-task-branch",
      [
        { value: "", label: t.kanbanNoBranch },
        ...p.branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
      ],
    ],
  ] as const;

  return (
    <>
      <Drawer
        opened={Boolean(p.detail)}
        onClose={p.onClose}
        position="right"
        size="lg"
        withCloseButton={false}
        aria-label={task?.title ?? t.kanbanWorkspaceTitle}
      >
        {task && (
          <Stack gap="md" data-testid="tenant-kanban-drawer">
            <Group justify="space-between" align="flex-start" gap="xs" wrap="wrap">
              <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
                <Group gap="xs" wrap="wrap">
                  <Badge variant="light" color="teal" size="xs" ff="monospace">
                    {task.task_number}
                  </Badge>
                  <Badge variant="light" color="gray" size="xs" ff="monospace">
                    v{task.version_lock}
                  </Badge>
                </Group>
                <Text size="xs" c="dimmed">
                  {task.created_by_email ?? "—"} ·{" "}
                  {formatLocalizedDateTime(task.created_at, locale)}
                </Text>
              </Stack>
              <Button
                type="button"
                variant="default"
                size="xs"
                onClick={p.onClose}
                data-testid="drawer-close-btn"
                leftSection={<X className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.kanbanCloseDetailBtn}
              </Button>
            </Group>

            {p.feedback}
            {p.staleConflict && <StaleVersionBanner onReload={p.onReload} reloading={p.busy} />}
            {p.readOnly && (
              <Alert color="yellow" variant="light" py="xs" fz="xs">
                {t.kanbanReadOnlyNotice}
              </Alert>
            )}

            <Paper
              withBorder
              radius="md"
              p="md"
              component="form"
              onSubmit={handleSave}
              data-testid="drawer-task-form"
            >
              <Stack gap="sm">
                <TextInput
                  name="title"
                  size="sm"
                  fw={600}
                  required
                  withAsterisk={false}
                  disabled={p.readOnly}
                  label={t.kanbanTaskTitleLabel}
                  value={form.title}
                  onChange={(e) => setField("title", e.currentTarget.value)}
                  data-testid="drawer-task-title"
                />
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                  {selects.map(([k, label, testId, data]) => (
                    <NativeSelect
                      key={k}
                      size="xs"
                      disabled={p.readOnly}
                      label={label}
                      value={form[k]}
                      onChange={(e) => setField(k, e.currentTarget.value)}
                      data={data}
                      data-testid={testId}
                    />
                  ))}
                </SimpleGrid>
                <DateInput
                  size="xs"
                  disabled={p.readOnly}
                  label={t.kanbanDueDateLabel}
                  valueFormat="YYYY-MM-DD"
                  placeholder={t.kanbanDueDatePlaceholder}
                  clearable
                  leftSection={<Calendar className="h-3.5 w-3.5" aria-hidden="true" />}
                  value={form.dueDate || null}
                  onChange={(val) => setField("dueDate", val ?? "")}
                  data-testid="drawer-task-due-date"
                />
                <TenantKanbanTagEditor
                  tags={form.tags}
                  readOnly={p.readOnly}
                  onChange={(next) => setField("tags", next)}
                />
                <Textarea
                  name="description"
                  size="xs"
                  minRows={3}
                  disabled={p.readOnly}
                  label={t.kanbanDescriptionLabel}
                  placeholder={t.kanbanDescriptionPlaceholder}
                  value={form.description}
                  onChange={(e) => setField("description", e.currentTarget.value)}
                  data-testid="drawer-task-description"
                />
                {!p.readOnly && (
                  <Group justify="space-between" pt="xs">
                    <Button
                      type="submit"
                      size="xs"
                      color="teal"
                      loading={p.busy}
                      disabled={p.busy || !form.title.trim()}
                      data-testid="drawer-task-save-btn"
                      leftSection={<Save className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      {t.kanbanSaveTaskBtn}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      color="red"
                      variant="light"
                      disabled={p.busy}
                      onClick={() => setConfirmDeleteOpen(true)}
                      data-testid="drawer-task-delete-btn"
                      leftSection={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      {t.kanbanDeleteTaskBtn}
                    </Button>
                  </Group>
                )}
              </Stack>
            </Paper>

            <Divider />
            <TenantKanbanComments
              comments={p.detail?.comments ?? []}
              readOnly={p.readOnly}
              busy={p.busy}
              onAddComment={(body) => p.onAddComment(task.id, body)}
            />
          </Stack>
        )}
      </Drawer>

      <ConfirmDangerModal
        open={confirmDeleteOpen && Boolean(task)}
        title={t.kanbanDeleteConfirmTitle}
        description={t.kanbanDeleteConfirmDesc}
        confirmLabel={t.kanbanDeleteTaskBtn}
        loading={p.busy}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          if (!task) return;
          await p.onDelete(task.id);
          setConfirmDeleteOpen(false);
        }}
      />
    </>
  );
}
