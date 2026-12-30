import { Alert, Divider, Group, Paper, Stack, Table, Text } from "@mantine/core";
import { RotateCcw } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CustomerOrder } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface CustomerOrdersPanelProps {
  orders: CustomerOrder[];
}

export function CustomerOrdersPanel({ orders }: CustomerOrdersPanelProps) {
  const { locale, t } = useLocale();

  return (
    <Stack gap="md">
      {orders.length === 0 ? (
        <Paper withBorder radius="lg" p="xl" ta="center">
          <Text size="sm" c="dimmed">
            {t.ordersEmpty}
          </Text>
        </Paper>
      ) : (
        orders.map((order) => {
          const showDistinctPaymentStatus =
            order.payment_status.toLowerCase() !== order.status.toLowerCase();

          return (
            <Paper
              key={order.id}
              component="article"
              withBorder
              radius="lg"
              p={{ base: "md", sm: "lg" }}
              data-testid={`customer-order-${order.id}`}
            >
              <Stack gap="md">
                <Group justify="space-between" align="flex-start" gap="md" wrap="wrap">
                  <Stack gap={4} className="min-w-0">
                    <Group gap="xs" wrap="wrap">
                      <Text size="sm" fw={700} ff="monospace" className="break-all">
                        {order.order_number}
                      </Text>
                      <StatusBadge value={order.status} size="sm" />
                      {showDistinctPaymentStatus && (
                        <StatusBadge value={order.payment_status} size="sm" />
                      )}
                    </Group>
                    <Text size="xs" c="dimmed">
                      {t.branchLabel}:{" "}
                      <Text component="span" fw={600} c="var(--mantine-color-text)">
                        {order.branch_name}
                      </Text>{" "}
                      · {formatLocalizedDateTime(order.created_at, locale)}
                    </Text>
                  </Stack>

                  <div className="text-right">
                    <Text size="lg" fw={700}>
                      {formatMoney(order.total_cents, order.currency)}
                    </Text>
                    {order.refunded_cents > 0 && (
                      <Text size="xs" fw={600} ff="monospace" c="orange">
                        {t.refundedLabel}: {formatMoney(order.refunded_cents, order.currency)}
                      </Text>
                    )}
                  </div>
                </Group>

                {order.items.length > 0 && (
                  <>
                    <Divider />
                    <Table.ScrollContainer minWidth={480}>
                      <Table highlightOnHover verticalSpacing="xs">
                        <Table.Thead>
                          <Table.Tr>
                            <Table.Th>{t.orderItemColSku}</Table.Th>
                            <Table.Th>{t.orderItemColProduct}</Table.Th>
                            <Table.Th ta="right">{t.orderItemColQty}</Table.Th>
                            <Table.Th ta="right">{t.orderItemColUnitPrice}</Table.Th>
                          </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                          {order.items.map((item, idx) => (
                            <Table.Tr key={`${order.id}-${item.sku}-${idx}`}>
                              <Table.Td>
                                <Text size="xs" ff="monospace" c="dimmed">
                                  {item.sku}
                                </Text>
                              </Table.Td>
                              <Table.Td>
                                <Text size="xs" fw={500}>
                                  {item.product_name}
                                </Text>
                              </Table.Td>
                              <Table.Td ta="right">
                                <Text size="xs" ff="monospace">
                                  {item.quantity}
                                </Text>
                              </Table.Td>
                              <Table.Td ta="right">
                                <Text size="xs" ff="monospace" fw={600}>
                                  {formatMoney(item.unit_price_cents, order.currency)}
                                </Text>
                              </Table.Td>
                            </Table.Tr>
                          ))}
                        </Table.Tbody>
                      </Table>
                    </Table.ScrollContainer>
                  </>
                )}

                {order.refunds.length > 0 && (
                  <Alert
                    color="orange"
                    variant="light"
                    radius="md"
                    icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                    title={`${t.refundedLabel} (${order.refunds.length})`}
                  >
                    <Stack component="ul" gap={6} className="m-0 list-none p-0">
                      {order.refunds.map((refund, idx) => (
                        <Group
                          component="li"
                          key={`${order.id}-refund-${idx}`}
                          justify="space-between"
                          gap="xs"
                          wrap="wrap"
                        >
                          <Text size="xs">
                            <Text component="strong" ff="monospace" fw={700}>
                              {formatMoney(refund.amount_cents, order.currency)}
                            </Text>{" "}
                            — {refund.reason}
                          </Text>
                          <Text size="xs" ff="monospace" c="dimmed">
                            {formatLocalizedDateTime(refund.created_at, locale)}
                          </Text>
                        </Group>
                      ))}
                    </Stack>
                  </Alert>
                )}
              </Stack>
            </Paper>
          );
        })
      )}
    </Stack>
  );
}
