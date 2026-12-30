import { Badge, Button, Divider, Group, Paper, Stack, Table, Text, Title } from "@mantine/core";
import { CreditCard, Printer } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CommissionInvoice, CompanyBilling } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { StatusBadge, translateEnum } from "~/core/ui/StatusBadge";

interface BillingInvoicesSectionProps {
  billing: CompanyBilling;
  busy: boolean;
  onPrintInvoice: (invoiceId: string) => void;
  onRequestPayInvoice: (invoice: CommissionInvoice) => void;
}

export function BillingInvoicesSection({
  billing,
  busy,
  onPrintInvoice,
  onRequestPayInvoice,
}: BillingInvoicesSectionProps) {
  const { t } = useLocale();

  return (
    <>
      <Paper withBorder radius="md" p="lg" component="section">
        <Stack gap="md">
          <Title order={2} size="h5">
            {t.billingInvoicesHeading}
          </Title>

          <Stack gap="sm">
            {billing.invoices.length === 0 ? (
              <Text size="xs" c="dimmed">
                No 1% invoices issued yet. Click "{t.billingCloseMonthBtn}" to generate.
              </Text>
            ) : (
              billing.invoices.map((inv) => {
                const totalDue = inv.total_due_cents || inv.commission_due_cents;
                return (
                  <Paper
                    key={inv.id}
                    withBorder
                    radius="md"
                    p="md"
                    style={
                      inv.status === "overdue"
                        ? { borderColor: "var(--mantine-color-red-5)" }
                        : undefined
                    }
                  >
                    <Group justify="space-between" align="center" gap="md" wrap="wrap">
                      <Stack gap={4}>
                        <Group gap="xs" wrap="wrap">
                          <Text ff="monospace" size="sm" fw={700}>
                            {inv.invoice_number}
                          </Text>
                          <Badge
                            data-testid={`invoice-role-${inv.id}`}
                            variant="light"
                            color={inv.calculated_by_role === "msb_owner" ? "teal" : "gray"}
                            size="xs"
                            ff="monospace"
                          >
                            {t.billingCalculatedByLabel}: {inv.calculated_by_role}
                          </Badge>
                        </Group>

                        <Text size="xs" c="dimmed">
                          {inv.period_start && inv.period_end
                            ? `${inv.period_start.slice(0, 10)} → ${inv.period_end.slice(0, 10)}`
                            : inv.billing_month}{" "}
                          · {t.invoiceDueLabel} {inv.due_date}
                        </Text>

                        <Text size="xs" ff="monospace" c="dimmed">
                          {t.billingPlanFeeLabel} {formatMoney(inv.plan_fee_cents)} +{" "}
                          {t.billingModulesFeeLabel} {formatMoney(inv.modules_fee_cents)} +{" "}
                          {t.billingCommissionFeeLabel} {formatMoney(inv.commission_due_cents)} ={" "}
                          <Text component="strong" span fw={700} c="var(--mantine-color-text)">
                            {t.billingTotalDueLabel} {formatMoney(totalDue)}
                          </Text>
                        </Text>
                      </Stack>

                      <Group gap="xs" wrap="wrap">
                        <Text size="md" fw={700} c="teal">
                          {formatMoney(totalDue)}
                        </Text>

                        <Button
                          type="button"
                          data-testid={`print-invoice-${inv.id}`}
                          variant="default"
                          size="xs"
                          disabled={busy}
                          onClick={() => onPrintInvoice(inv.id)}
                          leftSection={<Printer className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                          {t.billingPrintInvoiceBtn}
                        </Button>

                        {inv.status === "paid" ? (
                          <StatusBadge value="paid" size="sm" />
                        ) : (
                          <>
                            {inv.status === "overdue" ? (
                              <span data-testid={`overdue-badge-${inv.id}`}>
                                <StatusBadge value="overdue" size="sm" />
                              </span>
                            ) : (
                              <StatusBadge value={inv.status} size="sm" />
                            )}
                            <Button
                              type="button"
                              size="xs"
                              disabled={busy}
                              onClick={() => onRequestPayInvoice(inv)}
                              leftSection={
                                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                              }
                            >
                              {t.billingPayInvoiceBtn}
                            </Button>
                          </>
                        )}
                      </Group>
                    </Group>

                    {inv.module_breakdown.length > 0 && (
                      <>
                        <Divider my="sm" />
                        <Group gap="xs" wrap="wrap">
                          {inv.module_breakdown.map((m) => (
                            <Badge
                              key={m.module_code}
                              data-testid={`invoice-module-${inv.id}-${m.module_code}`}
                              variant="light"
                              color="teal"
                              size="xs"
                              ff="monospace"
                            >
                              {m.module_name || m.name || m.module_code}:{" "}
                              {formatMoney(m.effective_price_cents)}
                            </Badge>
                          ))}
                        </Group>
                      </>
                    )}

                    {inv.branch_breakdown.length > 0 && (
                      <>
                        <Divider my="sm" />
                        <Group gap="xs" wrap="wrap">
                          {inv.branch_breakdown.map((b) => (
                            <Badge
                              key={b.branch_id}
                              variant="light"
                              color="gray"
                              size="xs"
                              ff="monospace"
                            >
                              {b.branch_name}: {formatMoney(b.net_sales_cents)} → 1%{" "}
                              {formatMoney(b.commission_cents)}
                            </Badge>
                          ))}
                        </Group>
                      </>
                    )}
                  </Paper>
                );
              })
            )}
          </Stack>
        </Stack>
      </Paper>

      <Paper withBorder radius="md" p="lg" component="section">
        <Title order={2} size="h5" mb="sm">
          {t.billingAccrualsHeading}
        </Title>
        <Table.ScrollContainer minWidth={680}>
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t.colOrder}</Table.Th>
                <Table.Th>{t.colBranch}</Table.Th>
                <Table.Th>{t.colType}</Table.Th>
                <Table.Th>{t.colGrossAmount}</Table.Th>
                <Table.Th>{t.colFee1Pct}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {billing.recent_accruals.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={5} ta="center" py="lg">
                    <Text size="xs" c="dimmed">
                      —
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                billing.recent_accruals.map((a) => (
                  <Table.Tr key={a.id}>
                    <Table.Td ff="monospace">{a.order_number}</Table.Td>
                    <Table.Td>{a.branch_name}</Table.Td>
                    <Table.Td>
                      <Badge
                        variant="light"
                        size="xs"
                        color={a.entry_type === "refund_reversal" ? "red" : "teal"}
                      >
                        {translateEnum(a.entry_type, t)}
                      </Badge>
                    </Table.Td>
                    <Table.Td>{formatMoney(a.gross_amount_cents)}</Table.Td>
                    <Table.Td ff="monospace" fw={600}>
                      {formatMoney(a.commission_cents)}
                    </Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
    </>
  );
}
