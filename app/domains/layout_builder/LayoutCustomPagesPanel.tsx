import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Code,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { ChevronDown, ChevronUp, ExternalLink, FileText, Plus, Trash2 } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category, CustomPage } from "~/core/schemas";
import { CustomPageSectionEditor } from "./CustomPageSectionEditor";
import {
  createStarterCustomPage,
  getCustomPageSlugError,
  isReservedPageSlug,
  normalizeSlug,
  uniqueSlug,
} from "./validators";

const MONO_STYLE = {
  input: {
    fontFamily: "var(--mantine-font-family-monospace)",
    fontSize: "var(--mantine-font-size-xs)",
  },
};

type PageTextKey = "title" | "title_vi" | "subtitle" | "subtitle_vi" | "seo_title" | "seo_title_vi";

export interface LayoutCustomPagesPanelProps {
  pages: CustomPage[];
  categories: Category[];
  canEdit: boolean;
  expandedPageId: string | null;
  onExpandedPageIdChange: (id: string | null) => void;
  onPagesChange: (next: CustomPage[]) => void;
  onAddPageToMenu: (page: CustomPage) => void;
  onAddPageToSidebar: (page: CustomPage) => void;
}

export function LayoutCustomPagesPanel({
  pages,
  categories,
  canEdit,
  expandedPageId,
  onExpandedPageIdChange,
  onPagesChange,
  onAddPageToMenu,
  onAddPageToSidebar,
}: LayoutCustomPagesPanelProps) {
  const { t } = useLocale();

  const textFields: Array<{ key: PageTextKey; label: string }> = [
    { key: "title", label: t.customPageTitleEn },
    { key: "title_vi", label: t.customPageTitleVi },
    { key: "subtitle", label: t.customPageSubtitleEn },
    { key: "subtitle_vi", label: t.customPageSubtitleVi },
    { key: "seo_title", label: t.customPageSeoTitleEn },
    { key: "seo_title_vi", label: t.customPageSeoTitleVi },
  ];

  function handleCreateNew() {
    const slug = uniqueSlug("about-us", pages);
    const created = createStarterCustomPage(slug);
    onPagesChange([...pages, created]);
    onExpandedPageIdChange(created.id);
  }

  function patchPage(id: string, patch: Partial<CustomPage>) {
    onPagesChange(pages.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function removePage(id: string) {
    onPagesChange(pages.filter((p) => p.id !== id));
    if (expandedPageId === id) onExpandedPageIdChange(null);
  }

  return (
    <Paper withBorder radius="md" p="lg" component="section" id="builder-custom-pages">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
          <Group gap="xs" align="flex-start" wrap="nowrap">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
            <div>
              <Title order={2} size="sm">
                {t.customPagesTitle}
              </Title>
              <Text size="xs" c="dimmed">
                {t.customPagesSubtitle}
              </Text>
            </div>
          </Group>
          {canEdit && (
            <Button
              type="button"
              size="xs"
              variant="light"
              color="teal"
              leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={handleCreateNew}
            >
              {t.customPagesNewBtn}
            </Button>
          )}
        </Group>

        {pages.length === 0 ? (
          <Paper withBorder radius="sm" p="md" ta="center">
            <Text size="xs" c="dimmed">
              {t.customPagesEmpty}
            </Text>
          </Paper>
        ) : (
          <Stack gap="sm">
            {pages.map((page) => {
              const isExpanded = expandedPageId === page.id;
              const pagePath = `${APP_ROUTES.PAGES_BASE}/${encodeURIComponent(page.slug)}`;
              const slugErr = getCustomPageSlugError(page, pages);
              const slugErrorText =
                slugErr === "reserved"
                  ? t.customPageSlugReservedError
                  : slugErr === "duplicate"
                    ? t.customPageSlugDuplicateError
                    : slugErr === "invalid"
                      ? t.customPageSlugInvalidError
                      : undefined;
              return (
                <Paper
                  key={page.id}
                  withBorder
                  radius="md"
                  p="md"
                  data-testid={`custom-page-card-${page.slug}`}
                >
                  <Stack gap="sm">
                    <Group justify="space-between" align="center" gap="sm" wrap="wrap">
                      <Group gap="xs" wrap="wrap">
                        <Text size="sm" fw={600}>
                          {page.title || page.slug}
                        </Text>
                        <Badge size="xs" variant="light" color={page.published ? "teal" : "gray"}>
                          {page.published ? t.statusPublished : t.statusDraft}
                        </Badge>
                        <Code fz="xs">{pagePath}</Code>
                      </Group>

                      <Group gap={6} wrap="wrap">
                        {canEdit && (
                          <>
                            <Button
                              type="button"
                              size="compact-xs"
                              variant="default"
                              onClick={() => onAddPageToMenu(page)}
                            >
                              {t.customPageAddTopMenu}
                            </Button>
                            <Button
                              type="button"
                              size="compact-xs"
                              variant="default"
                              onClick={() => onAddPageToSidebar(page)}
                            >
                              {t.customPageAddSidebar}
                            </Button>
                          </>
                        )}
                        <Anchor
                          href={pagePath}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="xs"
                          className="inline-flex items-center gap-1 font-medium"
                        >
                          {t.customPagePreview}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Anchor>
                        <Button
                          type="button"
                          size="compact-xs"
                          variant={isExpanded ? "filled" : "light"}
                          color="teal"
                          rightSection={
                            isExpanded ? (
                              <ChevronUp className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3 w-3" aria-hidden="true" />
                            )
                          }
                          onClick={() => onExpandedPageIdChange(isExpanded ? null : page.id)}
                        >
                          {isExpanded ? t.customPageCollapse : t.customPageEdit}
                        </Button>
                        {canEdit && (
                          <ActionIcon
                            type="button"
                            size="sm"
                            variant="subtle"
                            color="red"
                            aria-label={`${t.customPageDelete} ${page.title || page.slug}`}
                            onClick={() => removePage(page.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </ActionIcon>
                        )}
                      </Group>
                    </Group>

                    {isExpanded && (
                      <Stack gap="sm" pt="xs">
                        <Divider />
                        <Group justify="space-between" align="flex-end" gap="sm" wrap="wrap">
                          <TextInput
                            size="xs"
                            disabled={!canEdit}
                            label={t.customPageSlugLabel}
                            description={t.customPageSlugHint}
                            error={slugErrorText}
                            value={page.slug}
                            onChange={(e) =>
                              patchPage(page.id, {
                                slug: e.currentTarget.value
                                  .toLowerCase()
                                  .replace(/[^a-z0-9-]+/g, "-"),
                              })
                            }
                            onBlur={() => {
                              const normalized = normalizeSlug(page.slug);
                              if (!normalized || isReservedPageSlug(normalized)) return;
                              if (normalized !== page.slug)
                                patchPage(page.id, { slug: normalized });
                            }}
                            style={{ flex: 1, minWidth: 220 }}
                            styles={MONO_STYLE}
                          />
                          <Switch
                            size="xs"
                            disabled={!canEdit}
                            label={t.customPagePublishedSwitch}
                            checked={page.published}
                            onChange={(e) =>
                              patchPage(page.id, { published: e.currentTarget.checked })
                            }
                          />
                        </Group>

                        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xs">
                          {textFields.map(({ key, label }) => (
                            <TextInput
                              key={key}
                              size="xs"
                              disabled={!canEdit}
                              label={label}
                              value={page[key] ?? ""}
                              onChange={(e) => patchPage(page.id, { [key]: e.currentTarget.value })}
                            />
                          ))}
                          <Textarea
                            size="xs"
                            rows={2}
                            disabled={!canEdit}
                            label={t.customPageSeoDescEn}
                            value={page.seo_description ?? ""}
                            onChange={(e) =>
                              patchPage(page.id, { seo_description: e.currentTarget.value })
                            }
                          />
                          <Textarea
                            size="xs"
                            rows={2}
                            disabled={!canEdit}
                            label={t.customPageSeoDescVi}
                            value={page.seo_description_vi ?? ""}
                            onChange={(e) =>
                              patchPage(page.id, { seo_description_vi: e.currentTarget.value })
                            }
                          />
                        </SimpleGrid>

                        <Divider />

                        <CustomPageSectionEditor
                          sections={page.sections}
                          categories={categories}
                          canEdit={canEdit}
                          onChange={(nextSections) =>
                            patchPage(page.id, { sections: nextSections })
                          }
                        />
                      </Stack>
                    )}
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
