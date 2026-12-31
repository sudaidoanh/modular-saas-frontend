import {
  ActionIcon,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import { Plus, Trash2 } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CustomPageSectionItem } from "~/core/schemas";

export interface CustomPageCardsEditorProps {
  items: CustomPageSectionItem[];
  canEdit: boolean;
  onChange: (next: CustomPageSectionItem[]) => void;
}

export function CustomPageCardsEditor({ items, canEdit, onChange }: CustomPageCardsEditorProps) {
  const { t } = useLocale();

  function updateItem(idx: number, patch: Partial<CustomPageSectionItem>) {
    onChange(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  return (
    <Stack gap="xs" mt={4}>
      <Group justify="space-between" align="center">
        <Text size="xs" fw={600}>
          {t.customPageSectionCardsTitle} ({items.length})
        </Text>
        {canEdit && (
          <Button
            type="button"
            size="compact-xs"
            variant="default"
            leftSection={<Plus className="h-3 w-3" aria-hidden="true" />}
            onClick={() =>
              onChange([
                ...items,
                { title: "New Card", title_vi: "Thẻ mới", description: "", description_vi: "" },
              ])
            }
          >
            {t.customPageSectionAddCardBtn}
          </Button>
        )}
      </Group>

      {items.map((card, cIdx) => (
        <Paper key={cIdx} withBorder radius="sm" p="xs">
          <Stack gap="xs">
            <Group justify="space-between" align="flex-end" gap="xs" wrap="nowrap">
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs" style={{ flex: 1 }}>
                <TextInput
                  size="xs"
                  disabled={!canEdit}
                  label={t.customPageCardTitleEn}
                  value={card.title}
                  onChange={(e) => updateItem(cIdx, { title: e.currentTarget.value })}
                />
                <TextInput
                  size="xs"
                  disabled={!canEdit}
                  label={t.customPageCardTitleVi}
                  value={card.title_vi ?? ""}
                  onChange={(e) => updateItem(cIdx, { title_vi: e.currentTarget.value })}
                />
              </SimpleGrid>
              {canEdit && (
                <ActionIcon
                  type="button"
                  size="sm"
                  variant="subtle"
                  color="red"
                  mb={3}
                  aria-label={t.customPageRemoveCard}
                  onClick={() => onChange(items.filter((_, i) => i !== cIdx))}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </ActionIcon>
              )}
            </Group>
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
              <Textarea
                size="xs"
                rows={2}
                disabled={!canEdit}
                label={t.customPageCardDescEn}
                value={card.description}
                onChange={(e) => updateItem(cIdx, { description: e.currentTarget.value })}
              />
              <Textarea
                size="xs"
                rows={2}
                disabled={!canEdit}
                label={t.customPageCardDescVi}
                value={card.description_vi ?? ""}
                onChange={(e) => updateItem(cIdx, { description_vi: e.currentTarget.value })}
              />
            </SimpleGrid>
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}
