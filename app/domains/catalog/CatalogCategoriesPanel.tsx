import { Link } from "react-router";
import { ActionIcon, Badge, Button, Group, Paper, Stack, Table, Text, Title } from "@mantine/core";
import { Pencil, Trash2 } from "lucide-react";
import { PAGINATION_LIMITS, adminCatalogCategoryEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";

interface CatalogCategoriesPanelProps {
  categories: Category[];
  totalCategories: number;
  page: number;
  pageSize: number;
  canWrite: boolean;
  hasToken: boolean;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  onRequestDeleteCategory: (category: Category) => void;
}

export function CatalogCategoriesPanel({
  categories,
  totalCategories,
  page,
  pageSize,
  canWrite,
  hasToken,
  onPageChange,
  onPageSizeChange,
  onRequestDeleteCategory,
}: CatalogCategoriesPanelProps) {
  const { t } = useLocale();
  const showActions = canWrite && hasToken;

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="sm">
        <Title order={2} size="sm">
          {t.categoriesHeading} ({totalCategories})
        </Title>

        <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
          <Table.ScrollContainer minWidth={520}>
            <Table striped highlightOnHover verticalSpacing="xs" fz="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t.colCategory}</Table.Th>
                  <Table.Th>{t.colSlug}</Table.Th>
                  <Table.Th>{t.colVersion}</Table.Th>
                  {showActions && <Table.Th ta="right">{t.colActions}</Table.Th>}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {categories.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={showActions ? 4 : 3} ta="center" py="lg">
                      <Text size="xs" c="dimmed">
                        {t.recordNotFound}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  categories.map((category) => (
                    <Table.Tr key={category.id} data-testid={`category-row-${category.id}`}>
                      <Table.Td fw={600}>{category.name}</Table.Td>
                      <Table.Td ff="monospace" c="dimmed">
                        /{category.slug}
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Badge variant="light" color="gray" size="xs" ff="monospace">
                          v{category.version_lock}
                        </Badge>
                      </Table.Td>
                      {showActions && (
                        <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                          <Group gap={6} justify="flex-end" wrap="nowrap">
                            <Button
                              component={Link}
                              to={adminCatalogCategoryEditPath(category.id)}
                              data-testid={`edit-category-${category.id}`}
                              variant="default"
                              size="compact-xs"
                              leftSection={<Pencil className="h-3 w-3" aria-hidden="true" />}
                            >
                              {t.actionEdit}
                            </Button>
                            <ActionIcon
                              type="button"
                              variant="light"
                              color="red"
                              size="sm"
                              aria-label={`Delete category ${category.name}`}
                              data-testid={`delete-category-${category.id}`}
                              onClick={() => onRequestDeleteCategory(category)}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </ActionIcon>
                          </Group>
                        </Table.Td>
                      )}
                    </Table.Tr>
                  ))
                )}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>

        <PaginationBar
          page={page}
          pageSize={pageSize}
          total={totalCategories}
          maxPage={PAGINATION_LIMITS.MAX_PAGE}
          pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </Stack>
    </Paper>
  );
}
