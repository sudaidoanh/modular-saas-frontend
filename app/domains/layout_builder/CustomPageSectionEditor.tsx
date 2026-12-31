import { useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category, CustomPageSection, CustomPageSectionType } from "~/core/schemas";
import { CustomPageCardsEditor } from "./CustomPageCardsEditor";
import { createEmptySection } from "./validators";

const MONO_STYLE = {
  input: {
    fontFamily: "var(--mantine-font-family-monospace)",
    fontSize: "var(--mantine-font-size-xs)",
  },
};

export interface CustomPageSectionEditorProps {
  sections: CustomPageSection[];
  categories: Category[];
  canEdit: boolean;
  onChange: (next: CustomPageSection[]) => void;
}

export function CustomPageSectionEditor({
  sections,
  categories,
  canEdit,
  onChange,
}: CustomPageSectionEditorProps) {
  const { t } = useLocale();
  const [newType, setNewType] = useState<CustomPageSectionType>("rich_text");

  const typeOptions: Array<{ value: CustomPageSectionType; label: string }> = [
    { value: "hero", label: t.customPageSectionHero },
    { value: "rich_text", label: t.customPageSectionRichText },
    { value: "cards", label: t.customPageSectionCards },
    { value: "cta_banner", label: t.customPageSectionCtaBanner },
    { value: "branches", label: t.customPageSectionBranches },
    { value: "products", label: t.customPageSectionProducts },
  ];
  const typeLabelMap = new Map(typeOptions.map((o) => [o.value, o.label]));

  function patchSection(idx: number, patch: Partial<CustomPageSection>) {
    onChange(sections.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function moveSection(idx: number, delta: -1 | 1) {
    const target = idx + delta;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  }

  return (
    <Stack gap="sm">
      <Group justify="space-between" align="flex-end" gap="sm" wrap="wrap">
        <Text size="xs" fw={700} tt="uppercase" c="dimmed">
          {t.customPageSectionsTitle} ({sections.length})
        </Text>
        {canEdit && (
          <Group gap="xs" align="flex-end" wrap="nowrap">
            <NativeSelect
              size="xs"
              aria-label={t.customPageSectionTypeLabel}
              value={newType}
              data={typeOptions}
              onChange={(e) => setNewType(e.currentTarget.value as CustomPageSectionType)}
            />
            <Button
              type="button"
              size="xs"
              variant="default"
              leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => onChange([...sections, createEmptySection(newType)])}
            >
              {t.customPageAddSectionBtn}
            </Button>
          </Group>
        )}
      </Group>

      {sections.map((section, idx) => (
        <Paper key={section.id} withBorder radius="sm" p="sm">
          <Stack gap="xs">
            <Group justify="space-between" align="center" gap="xs" wrap="wrap">
              <Group gap="xs">
                <Badge size="xs" variant="light" color="teal" ff="monospace">
                  #{idx + 1} · {typeLabelMap.get(section.type) ?? section.type}
                </Badge>
                <NativeSelect
                  size="xs"
                  disabled={!canEdit}
                  aria-label={`${t.customPageSectionTypeLabel} ${idx + 1}`}
                  value={section.type}
                  data={typeOptions}
                  onChange={(e) => {
                    const nextType = e.currentTarget.value as CustomPageSectionType;
                    patchSection(idx, {
                      type: nextType,
                      ...(nextType === "cards" && !section.items?.length
                        ? { items: createEmptySection("cards").items }
                        : {}),
                    });
                  }}
                />
              </Group>

              {canEdit && (
                <Group gap={4}>
                  <ActionIcon
                    type="button"
                    size="sm"
                    variant="subtle"
                    disabled={idx === 0}
                    aria-label={t.customPageMoveUp}
                    onClick={() => moveSection(idx, -1)}
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </ActionIcon>
                  <ActionIcon
                    type="button"
                    size="sm"
                    variant="subtle"
                    disabled={idx === sections.length - 1}
                    aria-label={t.customPageMoveDown}
                    onClick={() => moveSection(idx, 1)}
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </ActionIcon>
                  <ActionIcon
                    type="button"
                    size="sm"
                    variant="subtle"
                    color="red"
                    aria-label={t.customPageRemoveSection}
                    onClick={() => onChange(sections.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </ActionIcon>
                </Group>
              )}
            </Group>

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xs">
              <TextInput
                size="xs"
                disabled={!canEdit}
                label={t.customPageSectionHeadingEn}
                value={section.heading}
                onChange={(e) => patchSection(idx, { heading: e.currentTarget.value })}
              />
              <TextInput
                size="xs"
                disabled={!canEdit}
                label={t.customPageSectionHeadingVi}
                value={section.heading_vi ?? ""}
                onChange={(e) => patchSection(idx, { heading_vi: e.currentTarget.value })}
              />
            </SimpleGrid>

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xs">
              <Textarea
                size="xs"
                rows={section.type === "rich_text" ? 4 : 2}
                disabled={!canEdit}
                label={t.customPageSectionBodyEn}
                value={section.body}
                onChange={(e) => patchSection(idx, { body: e.currentTarget.value })}
              />
              <Textarea
                size="xs"
                rows={section.type === "rich_text" ? 4 : 2}
                disabled={!canEdit}
                label={t.customPageSectionBodyVi}
                value={section.body_vi ?? ""}
                onChange={(e) => patchSection(idx, { body_vi: e.currentTarget.value })}
              />
            </SimpleGrid>

            {(section.type === "hero" || section.type === "cta_banner") && (
              <SimpleGrid cols={{ base: 1, md: 3 }} spacing="xs">
                <TextInput
                  size="xs"
                  disabled={!canEdit}
                  label={t.customPageSectionCtaLabelEn}
                  value={section.cta_label ?? ""}
                  onChange={(e) => patchSection(idx, { cta_label: e.currentTarget.value })}
                />
                <TextInput
                  size="xs"
                  disabled={!canEdit}
                  label={t.customPageSectionCtaLabelVi}
                  value={section.cta_label_vi ?? ""}
                  onChange={(e) => patchSection(idx, { cta_label_vi: e.currentTarget.value })}
                />
                <TextInput
                  size="xs"
                  disabled={!canEdit}
                  label={t.customPageSectionCtaHref}
                  placeholder="/catalog"
                  value={section.cta_href ?? ""}
                  onChange={(e) => patchSection(idx, { cta_href: e.currentTarget.value })}
                  styles={MONO_STYLE}
                />
              </SimpleGrid>
            )}

            {section.type === "products" &&
              (categories.length > 0 ? (
                <NativeSelect
                  size="xs"
                  disabled={!canEdit}
                  label={t.customPageSectionCategoryLabel}
                  value={section.category_slug ?? ""}
                  data={[
                    { value: "", label: t.customPageSectionAllCategories },
                    ...categories.map((c) => ({ value: c.slug, label: `${c.name} (${c.slug})` })),
                  ]}
                  onChange={(e) => patchSection(idx, { category_slug: e.currentTarget.value })}
                />
              ) : (
                <TextInput
                  size="xs"
                  disabled={!canEdit}
                  label={t.customPageSectionCategoryLabel}
                  placeholder={t.customPageSectionAllCategories}
                  value={section.category_slug ?? ""}
                  onChange={(e) => patchSection(idx, { category_slug: e.currentTarget.value })}
                  styles={MONO_STYLE}
                />
              ))}

            {section.type === "cards" && (
              <CustomPageCardsEditor
                items={section.items ?? []}
                canEdit={canEdit}
                onChange={(nextItems) => patchSection(idx, { items: nextItems })}
              />
            )}
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}
