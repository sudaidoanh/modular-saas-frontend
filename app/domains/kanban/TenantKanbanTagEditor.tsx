import { useState } from "react";
import { ActionIcon, Badge, Button, Group, Stack, Text, TextInput } from "@mantine/core";
import { Plus, X } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";

interface TenantKanbanTagEditorProps {
  tags: string[];
  readOnly: boolean;
  onChange: (nextTags: string[]) => void;
}

export function TenantKanbanTagEditor({ tags, readOnly, onChange }: TenantKanbanTagEditorProps) {
  const { t } = useLocale();
  const [draft, setDraft] = useState("");

  function handleAdd() {
    const clean = draft.trim();
    if (clean && !tags.includes(clean)) onChange([...tags, clean]);
    setDraft("");
  }

  return (
    <Stack gap={6}>
      <Text size="xs" fw={500}>
        {t.kanbanTagsLabel}
      </Text>
      <Group gap={6} wrap="wrap">
        {tags.map((tag) => (
          <Badge
            key={tag}
            size="sm"
            variant="light"
            color="teal"
            rightSection={
              !readOnly ? (
                <ActionIcon
                  type="button"
                  size={14}
                  variant="transparent"
                  color="teal"
                  aria-label={`Remove ${tag}`}
                  data-testid={`drawer-tag-remove-${tag}`}
                  onClick={() => onChange(tags.filter((item) => item !== tag))}
                >
                  <X className="h-3 w-3" />
                </ActionIcon>
              ) : undefined
            }
          >
            {tag}
          </Badge>
        ))}
      </Group>
      {!readOnly && (
        <Group gap="xs" wrap="nowrap">
          <TextInput
            flex={1}
            size="xs"
            value={draft}
            onChange={(e) => setDraft(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder={t.kanbanAddTagPlaceholder}
            data-testid="drawer-tag-input"
          />
          <Button
            type="button"
            size="xs"
            variant="default"
            onClick={handleAdd}
            data-testid="drawer-tag-add-btn"
            leftSection={<Plus className="h-3 w-3" aria-hidden="true" />}
          >
            {t.kanbanAddTagBtn}
          </Button>
        </Group>
      )}
    </Stack>
  );
}
