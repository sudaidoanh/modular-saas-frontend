import {
  ActionIcon,
  Button,
  Group,
  NativeSelect,
  Paper,
  Stack,
  Table,
  Text,
  TextInput,
} from "@mantine/core";
import { Activity, Send, X } from "lucide-react";
import { OUTBOX_STATUSES, PAGINATION_LIMITS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { OutboxEvent, OutboxQueueMetrics } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { RequestIdBadge } from "~/core/ui/RequestIdBadge";
import { StatusBadge, formatLocalizedDateTime, translateEnum } from "~/core/ui/StatusBadge";
import { OutboxQueueTelemetryCard } from "./OutboxQueueTelemetryCard";

interface OutboxEventsPanelProps {
  outboxEvents: OutboxEvent[];
  outboxTotal: number;
  outboxPage: number;
  outboxPageSize: number;
  outboxStatusFilter: string;
  requestIdFilter: string;
  relayBusy: boolean;
  queueMetrics?: OutboxQueueMetrics | null;
  dispatchBusy?: boolean;
  onStatusFilterChange: (value: string) => void;
  onRequestIdFilterChange: (value: string) => void;
  onTraceRequestId: (requestId: string) => void;
  onRelayOutbox: () => void;
  onDispatchQueue?: () => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

export function OutboxEventsPanel({
  outboxEvents,
  outboxTotal,
  outboxPage,
  outboxPageSize,
  outboxStatusFilter,
  requestIdFilter,
  relayBusy,
  queueMetrics = null,
  dispatchBusy = false,
  onStatusFilterChange,
  onRequestIdFilterChange,
  onTraceRequestId,
  onRelayOutbox,
  onDispatchQueue,
  onPageChange,
  onPageSizeChange,
}: OutboxEventsPanelProps) {
  const { locale, t } = useLocale();

  return (
    <Stack gap="md">
      <OutboxQueueTelemetryCard
        metrics={queueMetrics}
        dispatchBusy={dispatchBusy}
        onDispatchQueue={onDispatchQueue ?? (() => {})}
      />

      <Group justify="space-between" align="center" gap="sm" wrap="wrap">
        <Group gap="xs" wrap="wrap">
          <NativeSelect
            data-testid="outbox-status-filter"
            aria-label={t.allStatuses}
            value={outboxStatusFilter}
            onChange={(e) => onStatusFilterChange(e.currentTarget.value)}
            size="xs"
            data={[
              { value: "", label: t.allStatuses },
              ...OUTBOX_STATUSES.map((s) => ({ value: s, label: translateEnum(s, t) })),
            ]}
          />
          <TextInput
            data-testid="outbox-request-id-filter"
            aria-label={t.auditColRequestId}
            placeholder={t.auditRequestIdPlaceholder}
            value={requestIdFilter}
            onChange={(e) => onRequestIdFilterChange(e.currentTarget.value)}
            leftSection={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
            rightSection={
              requestIdFilter ? (
                <ActionIcon
                  type="button"
                  size="xs"
                  variant="subtle"
                  color="gray"
                  aria-label={t.clearRequestIdFilter}
                  onClick={() => onRequestIdFilterChange("")}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </ActionIcon>
              ) : undefined
            }
            size="xs"
            w={{ base: "100%", sm: 230 }}
          />
        </Group>
        <Button
          type="button"
          data-testid="outbox-relay-btn"
          color="teal"
          size="xs"
          loading={relayBusy}
          disabled={relayBusy}
          leftSection={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
          style={{ whiteSpace: "nowrap" }}
          onClick={onRelayOutbox}
        >
          {t.auditRelayBtn}
        </Button>
      </Group>

      <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
        <Table.ScrollContainer minWidth={960}>
          <Table highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colTimestamp}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.outboxColEventType}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.outboxColAggregate}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colStatus}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.outboxColAttempts}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.auditColRequestId}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.outboxColLastError}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {outboxEvents.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={7} py="xl">
                    <Text size="xs" c="dimmed" ta="center">
                      {t.auditNoOutbox}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                outboxEvents.map((ev) => (
                  <Table.Tr key={ev.id}>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <Text ff="monospace" size="11px" c="dimmed">
                        {formatLocalizedDateTime(ev.created_at, locale)}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <Text ff="monospace" fw={600} size="xs">
                        {ev.event_type}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text ff="monospace" size="11px" fw={500}>
                        {ev.aggregate_type}
                      </Text>
                      <Text ff="monospace" size="11px" c="dimmed">
                        {ev.aggregate_id}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <span data-testid={`outbox-status-${ev.id}`}>
                        <StatusBadge value={ev.status} size="xs" />
                      </span>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <Text ff="monospace" size="xs">
                        {ev.attempts} / {ev.max_attempts}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <RequestIdBadge
                        requestId={ev.request_id}
                        emptyPlaceholder="—"
                        onTrace={onTraceRequestId}
                      />
                    </Table.Td>
                    <Table.Td>
                      <Text ff="monospace" size="11px" c={ev.last_error ? "red" : "dimmed"}>
                        {ev.last_error || "—"}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <PaginationBar
        page={outboxPage}
        pageSize={outboxPageSize}
        total={outboxTotal}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </Stack>
  );
}
