import {
  Badge,
  Button,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { Activity, Layers, Zap } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { OutboxQueueMetrics } from "~/core/schemas";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";

export interface OutboxQueueTelemetryCardProps {
  metrics: OutboxQueueMetrics | null;
  dispatchBusy: boolean;
  onDispatchQueue: () => void;
}

export function OutboxQueueTelemetryCard({
  metrics,
  dispatchBusy,
  onDispatchQueue,
}: OutboxQueueTelemetryCardProps) {
  const { locale, t } = useLocale();
  if (!metrics) return null;

  return (
    <Paper withBorder radius="md" p="md" component="section" data-testid="outbox-queue-telemetry">
      <Stack gap="md">
        <Group justify="space-between" align="center" gap="sm" wrap="wrap">
          <Group gap="xs" wrap="wrap">
            <Layers className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <Title order={2} size="sm">
              {t.outboxQueueTitle}
            </Title>
            <Badge
              variant="light"
              color={metrics.auto_dispatch_enabled && metrics.running ? "teal" : "yellow"}
              size="xs"
              radius="sm"
              leftSection={<Activity className="h-3 w-3" aria-hidden="true" />}
            >
              {metrics.auto_dispatch_enabled
                ? t.outboxQueueAutoDispatchOn
                : t.outboxQueueAutoDispatchOff}
            </Badge>
          </Group>

          <Button
            type="button"
            data-testid="outbox-dispatch-btn"
            size="xs"
            loading={dispatchBusy}
            disabled={dispatchBusy}
            leftSection={<Zap className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={onDispatchQueue}
          >
            {t.outboxQueueDispatchBtn}
          </Button>
        </Group>

        <SimpleGrid cols={{ base: 2, sm: 5 }} spacing="xs">
          <Paper withBorder radius="sm" px="sm" py="xs">
            <Text size="11px" c="dimmed">
              {t.outboxQueueActiveQueues}
            </Text>
            <Text ff="monospace" size="sm" fw={700} mt={2}>
              {metrics.active_queues} / {metrics.max_queues}
            </Text>
          </Paper>
          <Paper withBorder radius="sm" px="sm" py="xs">
            <Text size="11px" c="dimmed">
              {t.outboxQueueDepth}
            </Text>
            <Text ff="monospace" size="sm" fw={700} c="yellow" mt={2}>
              {metrics.total_depth}
            </Text>
          </Paper>
          <Paper withBorder radius="sm" px="sm" py="xs">
            <Text size="11px" c="dimmed">
              {t.outboxQueueRelayed}
            </Text>
            <Text ff="monospace" size="sm" fw={700} c="teal" mt={2}>
              {metrics.total_relayed}
            </Text>
          </Paper>
          <Paper withBorder radius="sm" px="sm" py="xs">
            <Text size="11px" c="dimmed">
              {t.outboxQueueScaling}
            </Text>
            <Text ff="monospace" size="sm" fw={700} c="teal" mt={2}>
              +{metrics.scale_up_count} / -{metrics.scale_down_count}
            </Text>
          </Paper>
          <Paper withBorder radius="sm" px="sm" py="xs">
            <Text size="11px" c="dimmed">
              {t.outboxQueueAvgLatency}
            </Text>
            <Text ff="monospace" size="sm" fw={700} mt={2}>
              {metrics.avg_latency_ms.toFixed(1)} ms
            </Text>
          </Paper>
        </SimpleGrid>

        {metrics.queues.length > 0 && (
          <Stack gap={6}>
            <Text size="11px" fw={500} c="dimmed">
              {t.outboxQueuePartitionsHeading}
            </Text>
            <Group gap="xs" wrap="wrap">
              {metrics.queues.map((q) => (
                <Paper
                  key={q.queue_id}
                  withBorder
                  radius="sm"
                  px="xs"
                  py={6}
                  data-testid={`outbox-partition-${q.queue_id}`}
                >
                  <Group gap={6} wrap="nowrap">
                    <span
                      className={`h-2 w-2 rounded-full ${q.busy ? "bg-teal-500" : "bg-gray-400"}`}
                      aria-hidden="true"
                    />
                    <Text ff="monospace" size="11px" fw={600}>
                      {q.queue_id}
                    </Text>
                    <Text ff="monospace" size="11px" c="dimmed">
                      {t.outboxQueuePartitionDepth}: <strong>{q.depth}</strong>
                    </Text>
                    <Text ff="monospace" size="11px" c="dimmed">
                      {t.outboxQueuePartitionProcessed}: <strong>{q.processed}</strong>
                    </Text>
                    <Badge variant="light" color={q.busy ? "teal" : "gray"} size="xs" radius="sm">
                      {q.busy ? t.outboxQueuePartitionBusy : t.outboxQueuePartitionIdle}
                    </Badge>
                  </Group>
                </Paper>
              ))}
            </Group>
          </Stack>
        )}

        {metrics.recent_scale_events.length > 0 && (
          <>
            <Divider />
            <Stack gap={6}>
              <Text size="11px" fw={500} c="dimmed">
                {t.outboxQueueScaleEventsHeading}
              </Text>
              <Stack gap={6} component="ul" p={0} m={0} style={{ listStyle: "none" }}>
                {metrics.recent_scale_events.slice(0, 5).map((ev, idx) => (
                  <Paper
                    key={`${ev.timestamp}-${ev.action}-${idx}`}
                    withBorder
                    radius="sm"
                    px="xs"
                    py={6}
                    component="li"
                    data-testid={`outbox-scale-event-${idx}`}
                  >
                    <Group justify="space-between" align="center" gap="xs" wrap="wrap">
                      <Group gap="xs" wrap="wrap">
                        <Badge
                          variant="light"
                          color={ev.action === "scale_up" ? "teal" : "gray"}
                          size="xs"
                          radius="sm"
                        >
                          {ev.action === "scale_up"
                            ? t.outboxQueueScaleUpLabel
                            : ev.action === "scale_down"
                              ? t.outboxQueueScaleDownLabel
                              : ev.action}
                        </Badge>
                        <Text ff="monospace" size="11px">
                          queues={ev.active_queues}
                        </Text>
                        <Text ff="monospace" size="11px" c="dimmed">
                          {ev.reason}
                        </Text>
                        <Text ff="monospace" size="11px" c="dimmed">
                          depth={ev.depth} ({ev.avg_latency_ms.toFixed(1)} ms)
                        </Text>
                      </Group>
                      <Text ff="monospace" size="10px" c="dimmed">
                        {formatLocalizedDateTime(ev.timestamp, locale)}
                      </Text>
                    </Group>
                  </Paper>
                ))}
              </Stack>
            </Stack>
          </>
        )}
      </Stack>
    </Paper>
  );
}
