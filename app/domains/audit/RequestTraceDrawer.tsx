import { useEffect, useState, type ReactNode } from "react";
import {
  Alert,
  Badge,
  Center,
  Code,
  Drawer,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { Activity, CreditCard, Cpu, ScrollText, Send } from "lucide-react";
import { auditApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { RequestTraceTimeline } from "~/core/schemas";
import { RequestIdBadge } from "~/core/ui/RequestIdBadge";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

export interface RequestTraceDrawerProps {
  opened: boolean;
  requestId: string | null;
  onClose: () => void;
}

function formatCentsAmount(cents: number, currency: string): string {
  return `${(cents / 100).toFixed(2)} ${currency || "USD"}`;
}

function TraceSectionCard({
  testId,
  color,
  icon,
  title,
  count,
  children,
}: {
  testId: string;
  color: string;
  icon: ReactNode;
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <Paper withBorder radius="md" p="sm" data-testid={testId}>
      <Group gap="xs" mb="xs">
        <ThemeIcon variant="light" color={color} size="sm" radius="sm">
          {icon}
        </ThemeIcon>
        <Title order={4} size="xs">
          {title} ({count})
        </Title>
      </Group>
      {count === 0 ? (
        <Text size="xs" c="dimmed">
          —
        </Text>
      ) : (
        <Stack gap="xs">{children}</Stack>
      )}
    </Paper>
  );
}

export function RequestTraceDrawer({ opened, requestId, onClose }: RequestTraceDrawerProps) {
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const [trace, setTrace] = useState<RequestTraceTimeline | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const normalized = requestId?.trim() || "";
    if (!opened || !normalized || !token) {
      setTrace(null);
      setError("");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    auditApi
      .getRequestTrace(token, normalized)
      .then((res) => {
        if (!cancelled) setTrace(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setTrace(null);
          setError(err instanceof Error ? err.message : t.auditLoadFailed);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [opened, requestId, token, t.auditLoadFailed]);

  const auditCount = trace?.counts.audit_logs ?? trace?.audit_logs.length ?? 0;
  const outboxCount = trace?.counts.outbox_events ?? trace?.outbox_events.length ?? 0;
  const jobsCount = trace?.counts.async_jobs ?? trace?.async_jobs.length ?? 0;
  const paymentsCount = trace?.counts.payment_ledger ?? trace?.payment_ledger.length ?? 0;
  const totalRecords = auditCount + outboxCount + jobsCount + paymentsCount;

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="xl"
      transitionProps={{ duration: 0 }}
      title={
        <Group gap="xs" wrap="nowrap">
          <ThemeIcon variant="light" color="teal" size="sm" radius="sm">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          </ThemeIcon>
          <Title order={3} size="h5">
            {t.traceTimelineTitle}
          </Title>
        </Group>
      }
    >
      <Stack gap="md" data-testid="request-trace-drawer">
        <div>
          {requestId && <RequestIdBadge requestId={requestId} showLabel size="sm" />}
          <Text size="xs" c="dimmed" mt={6}>
            {t.traceTimelineSubtitle}
          </Text>
        </div>

        {loading && (
          <Center py="xl">
            <Loader size="sm" />
          </Center>
        )}

        {error && (
          <Alert color="red" variant="light" radius="md">
            {error}
          </Alert>
        )}

        {!loading && !error && trace && (
          <>
            <Group gap="xs" wrap="wrap" data-testid="trace-summary-counts">
              <Badge variant="light" color="teal" radius="sm" size="sm">
                {t.traceSectionAudit}: {auditCount}
              </Badge>
              <Badge variant="light" color="blue" radius="sm" size="sm">
                {t.traceSectionOutbox}: {outboxCount}
              </Badge>
              <Badge variant="light" color="violet" radius="sm" size="sm">
                {t.traceSectionJobs}: {jobsCount}
              </Badge>
              <Badge variant="light" color="orange" radius="sm" size="sm">
                {t.traceSectionPayments}: {paymentsCount}
              </Badge>
            </Group>

            {totalRecords === 0 ? (
              <Alert color="gray" variant="light" radius="md" data-testid="trace-timeline-empty">
                {t.traceTimelineEmpty}
              </Alert>
            ) : (
              <Stack gap="md">
                <TraceSectionCard
                  testId="trace-section-audit"
                  color="teal"
                  icon={<ScrollText className="h-3.5 w-3.5" aria-hidden="true" />}
                  title={t.traceSectionAudit}
                  count={trace.audit_logs.length}
                >
                  {trace.audit_logs.map((log) => (
                    <Paper key={log.id} withBorder radius="sm" p="xs">
                      <Group justify="space-between" gap="xs" wrap="wrap">
                        <Group gap="xs" wrap="wrap">
                          <Badge variant="light" color="teal" size="xs" ff="monospace">
                            {log.action}
                          </Badge>
                          <Text size="xs" fw={600}>
                            {log.actor_email}
                          </Text>
                          <StatusBadge value={log.actor_role} kind="role" size="xs" />
                        </Group>
                        <Text ff="monospace" size="11px" c="dimmed">
                          {formatLocalizedDateTime(log.created_at, locale)}
                        </Text>
                      </Group>
                      <Text ff="monospace" size="11px" c="dimmed" mt={4}>
                        {log.resource_type} / {log.resource_id}
                      </Text>
                    </Paper>
                  ))}
                </TraceSectionCard>

                <TraceSectionCard
                  testId="trace-section-outbox"
                  color="blue"
                  icon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
                  title={t.traceSectionOutbox}
                  count={trace.outbox_events.length}
                >
                  {trace.outbox_events.map((ev) => (
                    <Paper key={ev.id} withBorder radius="sm" p="xs">
                      <Group justify="space-between" gap="xs" wrap="wrap">
                        <Group gap="xs" wrap="wrap">
                          <Text ff="monospace" size="xs" fw={600}>
                            {ev.event_type}
                          </Text>
                          <StatusBadge value={ev.status} size="xs" />
                          <Text ff="monospace" size="11px" c="dimmed">
                            {ev.attempts}/{ev.max_attempts}
                          </Text>
                        </Group>
                        <Text ff="monospace" size="11px" c="dimmed">
                          {formatLocalizedDateTime(ev.created_at, locale)}
                        </Text>
                      </Group>
                      <Text ff="monospace" size="11px" c="dimmed" mt={4}>
                        {ev.aggregate_type} / {ev.aggregate_id}
                      </Text>
                      {ev.last_error && (
                        <Text ff="monospace" size="11px" c="red" mt={4}>
                          {ev.last_error}
                        </Text>
                      )}
                    </Paper>
                  ))}
                </TraceSectionCard>

                <TraceSectionCard
                  testId="trace-section-jobs"
                  color="violet"
                  icon={<Cpu className="h-3.5 w-3.5" aria-hidden="true" />}
                  title={t.traceSectionJobs}
                  count={trace.async_jobs.length}
                >
                  {trace.async_jobs.map((job) => (
                    <Paper key={job.id} withBorder radius="sm" p="xs">
                      <Group justify="space-between" gap="xs" wrap="wrap">
                        <Group gap="xs" wrap="wrap">
                          <Text ff="monospace" size="xs" fw={600}>
                            {job.job_type}
                          </Text>
                          <StatusBadge value={job.status} size="xs" />
                          {job.queue_lane && <Code fz="11px">{job.queue_lane}</Code>}
                        </Group>
                        {job.created_at && (
                          <Text ff="monospace" size="11px" c="dimmed">
                            {formatLocalizedDateTime(job.created_at, locale)}
                          </Text>
                        )}
                      </Group>
                      {job.error_message && (
                        <Text size="xs" c="red" mt={4}>
                          {job.error_message}
                        </Text>
                      )}
                    </Paper>
                  ))}
                </TraceSectionCard>

                <TraceSectionCard
                  testId="trace-section-payments"
                  color="orange"
                  icon={<CreditCard className="h-3.5 w-3.5" aria-hidden="true" />}
                  title={t.traceSectionPayments}
                  count={trace.payment_ledger.length}
                >
                  {trace.payment_ledger.map((pay) => (
                    <Paper key={pay.id} withBorder radius="sm" p="xs">
                      <Group justify="space-between" gap="xs" wrap="wrap">
                        <Group gap="xs" wrap="wrap">
                          <Badge variant="light" color="orange" size="xs" ff="monospace">
                            {pay.provider}
                          </Badge>
                          {pay.payment_type && (
                            <Text ff="monospace" size="xs" fw={600}>
                              {pay.payment_type}
                            </Text>
                          )}
                          {pay.status && <StatusBadge value={pay.status} size="xs" />}
                          <Text ff="monospace" size="xs" fw={600}>
                            {formatCentsAmount(pay.amount_cents, pay.currency)}
                          </Text>
                        </Group>
                        {pay.created_at && (
                          <Text ff="monospace" size="11px" c="dimmed">
                            {formatLocalizedDateTime(pay.created_at, locale)}
                          </Text>
                        )}
                      </Group>
                      {(pay.event_id || pay.reference_id) && (
                        <Text ff="monospace" size="11px" c="dimmed" mt={4}>
                          {[pay.event_id, pay.reference_id].filter(Boolean).join(" · ")}
                        </Text>
                      )}
                    </Paper>
                  ))}
                </TraceSectionCard>
              </Stack>
            )}
          </>
        )}
      </Stack>
    </Drawer>
  );
}
