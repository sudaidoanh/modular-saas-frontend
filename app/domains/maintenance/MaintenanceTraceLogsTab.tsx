import {
  Button,
  Code,
  Group,
  Paper,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Activity, X } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TraceLogsResponse } from "~/core/schemas";
import { RequestIdBadge } from "~/core/ui/RequestIdBadge";

export interface MaintenanceTraceLogsTabProps {
  traceLogs: TraceLogsResponse | null;
  requestIdFilter: string;
  onRequestIdFilterChange?: (value: string) => void;
  onApplyRequestIdFilter?: (requestId: string) => void;
}

function extractUniqueRequestIds(traceLogs: TraceLogsResponse | null): string[] {
  if (!traceLogs) return [];
  const ids = new Set<string>();
  for (const item of [...traceLogs.audit_logs, ...traceLogs.outbox_events]) {
    if (typeof item.request_id === "string" && item.request_id.trim()) {
      ids.add(item.request_id.trim());
    }
  }
  return Array.from(ids);
}

function TraceLogBlock({
  heading,
  emptyLabel,
  items,
}: {
  heading: string;
  emptyLabel: string;
  items: Record<string, unknown>[];
}) {
  return (
    <Paper withBorder radius="md" p="sm">
      <Title order={3} size="xs" mb="xs">
        {heading} ({items.length})
      </Title>
      {items.length === 0 ? (
        <Text size="xs" c="dimmed">
          {emptyLabel}
        </Text>
      ) : (
        <ScrollArea.Autosize mah={260}>
          <Code block fz="11px">
            {JSON.stringify(items, null, 2)}
          </Code>
        </ScrollArea.Autosize>
      )}
    </Paper>
  );
}

export function MaintenanceTraceLogsTab({
  traceLogs,
  requestIdFilter,
  onRequestIdFilterChange,
  onApplyRequestIdFilter,
}: MaintenanceTraceLogsTabProps) {
  const { t } = useLocale();
  const uniqueRequestIds = extractUniqueRequestIds(traceLogs);

  return (
    <Stack gap="sm" data-testid="inspector-logs-view">
      {onRequestIdFilterChange && onApplyRequestIdFilter && (
        <Group gap="xs" wrap="wrap">
          <TextInput
            data-testid="maint-trace-request-id-input"
            aria-label={t.auditColRequestId}
            placeholder={t.maintTraceRequestIdPlaceholder}
            value={requestIdFilter}
            onChange={(e) => onRequestIdFilterChange(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onApplyRequestIdFilter(requestIdFilter);
            }}
            leftSection={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
            size="xs"
            w={{ base: "100%", sm: 260 }}
          />
          <Button
            type="button"
            size="xs"
            variant="light"
            color="teal"
            data-testid="maint-trace-request-id-apply"
            onClick={() => onApplyRequestIdFilter(requestIdFilter)}
          >
            {t.traceRequestId}
          </Button>
          {requestIdFilter.trim() && (
            <Button
              type="button"
              size="xs"
              variant="subtle"
              color="gray"
              data-testid="maint-trace-request-id-clear"
              leftSection={<X className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => onApplyRequestIdFilter("")}
            >
              {t.clearRequestIdFilter}
            </Button>
          )}
        </Group>
      )}

      {uniqueRequestIds.length > 0 && (
        <Group gap="xs" wrap="wrap" data-testid="maint-trace-request-id-chips">
          <Text size="xs" c="dimmed" fw={500}>
            {t.requestIdLabel}:
          </Text>
          {uniqueRequestIds.map((id) => (
            <RequestIdBadge key={id} requestId={id} onTrace={onApplyRequestIdFilter} />
          ))}
        </Group>
      )}

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md">
        <TraceLogBlock
          heading={t.maintInspectorAuditLogsHeading}
          emptyLabel={t.maintInspectorNoLogs}
          items={traceLogs?.audit_logs ?? []}
        />
        <TraceLogBlock
          heading={t.maintInspectorOutboxHeading}
          emptyLabel={t.maintInspectorNoLogs}
          items={traceLogs?.outbox_events ?? []}
        />
      </SimpleGrid>
    </Stack>
  );
}
