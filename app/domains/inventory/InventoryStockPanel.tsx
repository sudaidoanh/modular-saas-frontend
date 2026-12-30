import { Link } from "react-router";
import { Badge, Button, Group, Paper, Stack, Table, Text, TextInput } from "@mantine/core";
import { Search, SlidersHorizontal } from "lucide-react";
import { PAGINATION_LIMITS, adminInventoryAdjustPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";

interface InventoryStockPanelProps {
  inventory: BranchInventory[];
  total: number;
  page: number;
  pageSize: number;
  filterQuery: string;
  canWrite: boolean;
  onFilterChange: (value: string) => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

export function InventoryStockPanel({
  inventory,
  total,
  page,
  pageSize,
  filterQuery,
  canWrite,
  onFilterChange,
  onPageChange,
  onPageSizeChange,
}: InventoryStockPanelProps) {
  const { t } = useLocale();

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <TextInput
            type="search"
            size="xs"
            data-testid="inventory-filter-input"
            aria-label={t.inventoryFilterPlaceholder}
            placeholder={t.inventoryFilterPlaceholder}
            value={filterQuery}
            onChange={(e) => onFilterChange(e.currentTarget.value)}
            leftSection={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
            w={{ base: "100%", sm: 260 }}
          />
          <Text size="xs" ff="monospace" c="dimmed">
            {t.paginationTotal}: {total}
          </Text>
        </Group>

        <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
          <Table.ScrollContainer minWidth={620}>
            <Table striped highlightOnHover verticalSpacing="xs" fz="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t.branchLabel}</Table.Th>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colSku}</Table.Th>
                  <Table.Th>{t.colProduct}</Table.Th>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>
                    {t.inventoryCurrentStockLabel}
                  </Table.Th>
                  {canWrite && <Table.Th ta="right">{t.colActions}</Table.Th>}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {inventory.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={canWrite ? 5 : 4} ta="center" py="lg">
                      <Text size="xs" c="dimmed">
                        {t.inventoryEmptyFilter}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  inventory.map((row) => (
                    <Table.Tr key={row.id} data-testid={`inventory-row-${row.id}`}>
                      <Table.Td>
                        <Group gap={6} wrap="nowrap">
                          <Text size="xs" fw={600}>
                            {row.branch_name}
                          </Text>
                          <Badge variant="light" color="gray" size="xs" ff="monospace">
                            {row.branch_code}
                          </Badge>
                        </Group>
                      </Table.Td>
                      <Table.Td ff="monospace" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                        {row.sku}
                      </Table.Td>
                      <Table.Td fw={500}>{row.product_name}</Table.Td>
                      <Table.Td ff="monospace" fw={700} c="teal" style={{ whiteSpace: "nowrap" }}>
                        {row.stock_qty}
                      </Table.Td>
                      {canWrite && (
                        <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                          <Button
                            component={Link}
                            to={adminInventoryAdjustPath(row.product_id, row.branch_id)}
                            data-testid={`stock-adjust-${row.id}`}
                            variant="default"
                            size="compact-xs"
                            leftSection={
                              <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                            }
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {t.inventoryAdjustBtn}
                          </Button>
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
          total={total}
          maxPage={PAGINATION_LIMITS.MAX_PAGE}
          pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </Stack>
    </Paper>
  );
}
