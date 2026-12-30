import { Group, Paper, Stack, Table, Text, Title } from "@mantine/core";
import { PAGINATION_LIMITS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { StockTransfer } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface InventoryTransferPanelProps {
  transfers: StockTransfer[];
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

export function InventoryTransferPanel({
  transfers,
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: InventoryTransferPanelProps) {
  const { locale, t } = useLocale();

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="sm">
        <Title order={2} size="sm">
          {t.inventoryTransfersHistory} ({total})
        </Title>

        <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
          <Table.ScrollContainer minWidth={720}>
            <Table striped highlightOnHover verticalSpacing="xs" fz="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colTimestamp}</Table.Th>
                  <Table.Th>
                    {t.colSku} / {t.colProduct}
                  </Table.Th>
                  <Table.Th>
                    {t.inventoryFromBranch} → {t.inventoryToBranch}
                  </Table.Th>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.inventoryQuantity}</Table.Th>
                  <Table.Th>{t.colActor}</Table.Th>
                  <Table.Th>{t.inventoryNotesLabel}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {transfers.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={6} ta="center" py="lg">
                      <Text size="xs" c="dimmed">
                        {t.recordNotFound}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  transfers.map((tr) => (
                    <Table.Tr key={tr.id} data-testid={`transfer-row-${tr.id}`}>
                      <Table.Td ff="monospace" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                        {formatLocalizedDateTime(tr.created_at, locale)}
                      </Table.Td>
                      <Table.Td>
                        <Group gap={6} wrap="wrap">
                          <Text
                            component="span"
                            size="xs"
                            ff="monospace"
                            c="dimmed"
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {tr.sku}
                          </Text>
                          <Text component="span" size="xs" fw={500}>
                            {tr.product_name}
                          </Text>
                        </Group>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Text component="span" size="xs" fw={500}>
                          {tr.from_branch_name}
                        </Text>
                        <Text component="span" size="xs" c="dimmed" mx={6}>
                          →
                        </Text>
                        <Text component="span" size="xs" fw={600} c="teal">
                          {tr.to_branch_name}
                        </Text>
                      </Table.Td>
                      <Table.Td ff="monospace" fw={700} style={{ whiteSpace: "nowrap" }}>
                        {tr.quantity}
                      </Table.Td>
                      <Table.Td c="dimmed">{tr.transferred_by_email}</Table.Td>
                      <Table.Td c="dimmed">{tr.notes || "—"}</Table.Td>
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
