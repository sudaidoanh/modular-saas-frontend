import { Badge, Paper, Stack, Table, Text, Title } from "@mantine/core";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { OrderDetail } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface OrderItemsRefundsPanelProps {
  order: OrderDetail;
}

export function OrderItemsRefundsPanel({ order }: OrderItemsRefundsPanelProps) {
  const { locale, t } = useLocale();

  return (
    <Stack gap="lg">
      <Paper withBorder p="md" radius="md">
        <Stack gap="sm">
          <Title order={2} size="sm">
            {t.orderItemsHeading} ({order.items.length})
          </Title>
          <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
            <Table.ScrollContainer minWidth={560}>
              <Table striped highlightOnHover verticalSpacing="xs" fz="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th style={{ whiteSpace: "nowrap" }}>{t.orderItemColSku}</Table.Th>
                    <Table.Th>{t.orderItemColProduct}</Table.Th>
                    <Table.Th style={{ whiteSpace: "nowrap" }}>{t.orderItemColQty}</Table.Th>
                    <Table.Th style={{ whiteSpace: "nowrap" }}>{t.orderItemColUnitPrice}</Table.Th>
                    <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                      {t.cartTotalLabel}
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {order.items.length === 0 ? (
                    <Table.Tr>
                      <Table.Td colSpan={5} ta="center" py="lg">
                        <Text size="xs" c="dimmed">
                          {t.recordNotFound}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ) : (
                    order.items.map((item, idx) => (
                      <Table.Tr key={item.id || `${item.sku}-${idx}`}>
                        <Table.Td ff="monospace" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                          {item.sku}
                        </Table.Td>
                        <Table.Td fw={500}>{item.product_name}</Table.Td>
                        <Table.Td ff="monospace" style={{ whiteSpace: "nowrap" }}>
                          {item.quantity}
                        </Table.Td>
                        <Table.Td ff="monospace" style={{ whiteSpace: "nowrap" }}>
                          {formatMoney(item.unit_price_cents, order.currency)}
                        </Table.Td>
                        <Table.Td
                          ta="right"
                          ff="monospace"
                          fw={600}
                          style={{ whiteSpace: "nowrap" }}
                        >
                          {formatMoney(item.unit_price_cents * item.quantity, order.currency)}
                        </Table.Td>
                      </Table.Tr>
                    ))
                  )}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Paper>
        </Stack>
      </Paper>

      <Paper withBorder p="md" radius="md">
        <Stack gap="sm">
          <Title order={2} size="sm">
            {t.orderRefundHistoryHeading} ({order.refunds.length})
          </Title>
          <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
            <Table.ScrollContainer minWidth={680}>
              <Table striped highlightOnHover verticalSpacing="xs" fz="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colTimestamp}</Table.Th>
                    <Table.Th style={{ whiteSpace: "nowrap" }}>{t.refundAmountLabel}</Table.Th>
                    <Table.Th style={{ whiteSpace: "nowrap" }}>{t.orderFeeReversalLabel}</Table.Th>
                    <Table.Th>{t.refundReasonLabel}</Table.Th>
                    <Table.Th style={{ whiteSpace: "nowrap" }}>{t.orderRestockedLabel}</Table.Th>
                    <Table.Th>{t.colActor}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {order.refunds.length === 0 ? (
                    <Table.Tr>
                      <Table.Td colSpan={6} ta="center" py="lg">
                        <Text size="xs" c="dimmed">
                          {t.orderNoRefunds}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ) : (
                    order.refunds.map((ref) => (
                      <Table.Tr key={ref.id} data-testid={`refund-history-${ref.id}`}>
                        <Table.Td ff="monospace" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                          {formatLocalizedDateTime(ref.created_at, locale)}
                        </Table.Td>
                        <Table.Td ff="monospace" fw={600} c="red" style={{ whiteSpace: "nowrap" }}>
                          {formatMoney(ref.amount_cents, order.currency)}
                        </Table.Td>
                        <Table.Td ff="monospace" c="teal" style={{ whiteSpace: "nowrap" }}>
                          -{formatMoney(ref.commission_reversal_cents, order.currency)}
                        </Table.Td>
                        <Table.Td>{ref.reason}</Table.Td>
                        <Table.Td style={{ whiteSpace: "nowrap" }}>
                          <Badge
                            size="xs"
                            variant="light"
                            color={ref.restock_items ? "teal" : "gray"}
                          >
                            {ref.restock_items ? "✓" : "—"}
                          </Badge>
                        </Table.Td>
                        <Table.Td c="dimmed">{ref.refunded_by_email}</Table.Td>
                      </Table.Tr>
                    ))
                  )}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Paper>
        </Stack>
      </Paper>
    </Stack>
  );
}
