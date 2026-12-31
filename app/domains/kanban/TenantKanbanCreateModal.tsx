import React, { useState } from "react";
import {
  Button,
  Group,
  Modal,
  NativeSelect,
  SimpleGrid,
  Stack,
  Textarea,
  TextInput,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { Calendar, Plus } from "lucide-react";
import {
  KANBAN_TASK_STATUS_LABEL_KEY,
  KANBAN_TASK_STATUSES,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_LABEL_KEY,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TenantKanbanAssignee, TenantKanbanBranch } from "~/core/schemas";

interface TenantKanbanCreateModalProps {
  opened: boolean;
  assignees: TenantKanbanAssignee[];
  branches: TenantKanbanBranch[];
  busy: boolean;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description?: string;
    status: string;
    priority: string;
    assignee_user_id: string | null;
    branch_id: string | null;
    due_date: string | null;
  }) => Promise<boolean>;
}

export function TenantKanbanCreateModal({
  opened,
  assignees,
  branches,
  busy,
  onClose,
  onCreate,
}: TenantKanbanCreateModalProps) {
  const { t } = useLocale();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [priority, setPriority] = useState("medium");
  const [assigneeId, setAssigneeId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [dueDate, setDueDate] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const ok = await onCreate({
      title: title.trim(),
      description: description.trim() || undefined,
      status,
      priority,
      assignee_user_id: assigneeId || null,
      branch_id: branchId || null,
      due_date: dueDate || null,
    });
    if (ok) {
      setTitle("");
      setDescription("");
      setDueDate("");
      onClose();
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title={t.kanbanNewTaskBtn} centered radius="md">
      <form onSubmit={handleSubmit} data-testid="tenant-kanban-create-modal-form">
        <Stack gap="sm">
          <TextInput
            name="title"
            size="xs"
            required
            withAsterisk={false}
            label={t.kanbanTaskTitleLabel}
            placeholder={t.kanbanTaskTitlePlaceholder}
            value={title}
            onChange={(e) => setTitle(e.currentTarget.value)}
            data-testid="create-task-title"
          />
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <NativeSelect
              size="xs"
              label={t.kanbanStatusLabel}
              value={status}
              onChange={(e) => setStatus(e.currentTarget.value)}
              data={KANBAN_TASK_STATUSES.map((s) => ({
                value: s,
                label: t[KANBAN_TASK_STATUS_LABEL_KEY[s]],
              }))}
              data-testid="create-task-status"
            />
            <NativeSelect
              size="xs"
              label={t.kanbanPriorityLabel}
              value={priority}
              onChange={(e) => setPriority(e.currentTarget.value)}
              data={TICKET_PRIORITIES.map((p) => ({
                value: p,
                label: t[TICKET_PRIORITY_LABEL_KEY[p]],
              }))}
              data-testid="create-task-priority"
            />
            <NativeSelect
              size="xs"
              label={t.kanbanAssigneeLabel}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.currentTarget.value)}
              data={[
                { value: "", label: t.supportUnassigned },
                ...assignees.map((a) => ({ value: a.user_id, label: a.full_name })),
              ]}
              data-testid="create-task-assignee"
            />
            <NativeSelect
              size="xs"
              label={t.kanbanBranchLabel}
              value={branchId}
              onChange={(e) => setBranchId(e.currentTarget.value)}
              data={[
                { value: "", label: t.kanbanNoBranch },
                ...branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
              ]}
              data-testid="create-task-branch"
            />
          </SimpleGrid>
          <DateInput
            size="xs"
            label={t.kanbanDueDateLabel}
            valueFormat="YYYY-MM-DD"
            placeholder={t.kanbanDueDatePlaceholder}
            clearable
            leftSection={<Calendar className="h-3.5 w-3.5" aria-hidden="true" />}
            value={dueDate || null}
            onChange={(val) => setDueDate(val ?? "")}
            data-testid="create-task-due-date"
          />
          <Textarea
            name="description"
            size="xs"
            minRows={2}
            label={t.kanbanDescriptionLabel}
            placeholder={t.kanbanDescriptionPlaceholder}
            value={description}
            onChange={(e) => setDescription(e.currentTarget.value)}
            data-testid="create-task-description"
          />
          <Group justify="flex-end" gap="xs" mt="xs">
            <Button type="button" variant="default" size="xs" onClick={onClose} disabled={busy}>
              {t.cancelAction}
            </Button>
            <Button
              type="submit"
              size="xs"
              color="teal"
              loading={busy}
              disabled={busy || !title.trim()}
              data-testid="create-task-submit"
              leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.kanbanNewTaskBtn}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
