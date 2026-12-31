import React, { useState } from "react";
import { Box, Button, Group, Paper, ScrollArea, Stack, Text, TextInput } from "@mantine/core";
import { Send } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TenantKanbanComment } from "~/core/schemas";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface TenantKanbanCommentsProps {
  comments: TenantKanbanComment[];
  readOnly: boolean;
  busy: boolean;
  onAddComment: (body: string) => Promise<boolean>;
}

export function TenantKanbanComments({
  comments,
  readOnly,
  busy,
  onAddComment,
}: TenantKanbanCommentsProps) {
  const { locale, t } = useLocale();
  const [body, setBody] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = body.trim();
    if (!clean || readOnly) return;
    if (await onAddComment(clean)) setBody("");
  }

  return (
    <Stack gap="xs">
      <Text size="xs" fw={700} tt="uppercase" c="dimmed">
        {t.kanbanCommentsHeading} ({comments.length})
      </Text>
      <Paper withBorder radius="md" p="xs" data-testid="drawer-comments-list">
        <ScrollArea.Autosize mah={240}>
          <Stack gap="xs" p={4}>
            {comments.length === 0 ? (
              <Text size="xs" c="dimmed" ta="center" py="sm">
                {t.kanbanNoComments}
              </Text>
            ) : (
              comments.map((c) => (
                <Paper
                  key={c.id}
                  withBorder
                  radius="md"
                  p="xs"
                  data-testid={`drawer-comment-${c.id}`}
                >
                  <Group justify="space-between" gap="xs" mb={4} wrap="wrap">
                    <Text size="11px" fw={600}>
                      {c.author_name}{" "}
                      <Text span size="10px" ff="monospace" c="dimmed">
                        ({c.author_email})
                      </Text>
                    </Text>
                    <Text size="10px" ff="monospace" c="dimmed">
                      {formatLocalizedDateTime(c.created_at, locale)}
                    </Text>
                  </Group>
                  <Text size="xs" lh={1.5} className="whitespace-pre-wrap">
                    {c.body}
                  </Text>
                </Paper>
              ))
            )}
          </Stack>
        </ScrollArea.Autosize>
      </Paper>

      {!readOnly && (
        <Box component="form" onSubmit={handleSubmit}>
          <Group gap="xs" wrap="nowrap">
            <TextInput
              flex={1}
              size="xs"
              value={body}
              onChange={(e) => setBody(e.currentTarget.value)}
              placeholder={t.kanbanCommentPlaceholder}
              data-testid="drawer-comment-input"
            />
            <Button
              type="submit"
              size="xs"
              color="teal"
              loading={busy}
              disabled={busy || !body.trim()}
              data-testid="drawer-comment-submit"
              leftSection={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.kanbanCommentSendBtn}
            </Button>
          </Group>
        </Box>
      )}
    </Stack>
  );
}
