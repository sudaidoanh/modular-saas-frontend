import { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Code,
  Group,
  Paper,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Activity, AlertTriangle, Download, Play, Upload, X } from "lucide-react";
import { jobsApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PAGINATION, PAGINATION_LIMITS, adminAuditTracePath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { JobsResponse } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { RequestIdBadge } from "~/core/ui/RequestIdBadge";
import { StatusBadge } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

const LOCATION_KEY_RE = /(location|path|url|uri|file|key|bucket|storage)/i;

function formatArtifactValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

function JobArtifactCell({
  summary,
  errorMessage,
  canDownloadCsv,
  onDownloadCsv,
}: {
  summary: Record<string, unknown>;
  errorMessage: string | null;
  canDownloadCsv: boolean;
  onDownloadCsv: () => void;
}) {
  if (errorMessage) {
    return (
      <Text size="xs" c="red">
        {errorMessage}
      </Text>
    );
  }

  const entries = Object.entries(summary ?? {});
  const badges: Array<[string, string]> = [];
  const locations: Array<[string, string]> = [];

  for (const [key, rawVal] of entries) {
    const formatted = formatArtifactValue(rawVal);
    if (LOCATION_KEY_RE.test(key) || formatted.length > 36 || formatted.includes("/")) {
      locations.push([key, formatted]);
    } else {
      badges.push([key, formatted]);
    }
  }

  return (
    <Group gap="xs" align="center" wrap="wrap">
      {badges.length === 0 && locations.length === 0 && (
        <Text size="xs" c="dimmed">
          —
        </Text>
      )}
      {badges.map(([key, val]) => (
        <Badge key={key} variant="light" color="gray" radius="sm" size="xs" ff="monospace">
          {key}: {val}
        </Badge>
      ))}
      {locations.map(([key, val]) => (
        <Code
          key={key}
          fz="11px"
          title={`${key}: ${val}`}
          style={{
            maxWidth: 240,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            display: "inline-block",
          }}
        >
          {val}
        </Code>
      ))}
      {canDownloadCsv && (
        <Button
          type="button"
          variant="default"
          size="compact-xs"
          leftSection={<Download className="h-3 w-3" aria-hidden="true" />}
          style={{ whiteSpace: "nowrap" }}
          onClick={onDownloadCsv}
        >
          CSV
        </Button>
      )}
    </Group>
  );
}

export function AsyncJobsView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const navigate = useNavigate();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const [data, setData] = useState<JobsResponse | null>(null);
  const [totalJobs, setTotalJobs] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [requestIdFilter, setRequestIdFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    const reqId = requestIdFilter.trim();
    const res = await jobsApi.listPaginated(token, {
      page,
      pageSize,
      ...(reqId ? { requestId: reqId } : {}),
    });
    setData({ cloud_provider: res.cloud_provider, jobs: res.items, dlq: res.dlq });
    setTotalJobs(res.total);
  }, [token, page, pageSize, requestIdFilter]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function uploadSampleCsv(corrupt: boolean) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const content = corrupt
        ? "sku,name,description,price_cents,stock_qty\n,Corrupt Row For DLQ,Negative price,-100,1\n"
        : `sku,name,description,price_cents,stock_qty\nCSV-${Date.now().toString().slice(-4)},Cloud Imported Edition,Via ${dashboard.cloud.provider},12900,15\n`;
      const fd = new FormData();
      fd.append(
        "file",
        new Blob([content], { type: "text/csv" }),
        corrupt ? "bad-rows.csv" : "batch-import.csv"
      );
      const res = await jobsApi.importProducts(token, fd);
      setMsg(`Uploaded to ${res.storage_location} (msg=${res.message_id})`);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function triggerExport() {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      const res = await jobsApi.exportOrders(token);
      setMsg(`Export queued (msg=${res.message_id})`);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(false);
    }
  }

  async function runWorker() {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      const res = await jobsApi.processWorker(token);
      setMsg(`Processed ${res.processed.length}, DLQ ${res.dead_lettered.length}`);
      await load();
      await reloadDashboard();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Worker failed");
    } finally {
      setBusy(false);
    }
  }

  async function downloadCsv(jobId: string) {
    if (!token) return;
    const blob = await jobsApi.downloadExportBlob(token, dashboard.company.slug, jobId);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${jobId.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Stack gap="lg">
      <div>
        <Title order={1} size="h2">
          {t.jobsTitle}
        </Title>
        <Text ff="monospace" size="xs" c="teal">
          cloud_provider={data?.cloud_provider || dashboard.cloud.provider}
        </Text>
      </div>

      {msg && (
        <Alert color="teal" variant="light" radius="md">
          {msg}
        </Alert>
      )}
      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}

      <Group gap="xs" wrap="wrap">
        <Button
          type="button"
          size="xs"
          disabled={busy}
          leftSection={<Upload className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => uploadSampleCsv(false)}
        >
          {t.enqueueValidCsv}
        </Button>
        <Button
          type="button"
          size="xs"
          variant="light"
          color="yellow"
          disabled={busy}
          leftSection={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => uploadSampleCsv(true)}
        >
          {t.enqueueCorruptCsv}
        </Button>
        <Button
          type="button"
          size="xs"
          variant="default"
          disabled={busy}
          leftSection={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={triggerExport}
        >
          {t.enqueueExport}
        </Button>
        <Button
          type="button"
          size="xs"
          color="teal"
          disabled={busy}
          leftSection={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={runWorker}
        >
          {t.runWorker}
        </Button>
        <TextInput
          data-testid="jobs-request-id-filter"
          aria-label={t.auditColRequestId}
          placeholder={t.auditRequestIdPlaceholder}
          value={requestIdFilter}
          onChange={(e) => {
            setRequestIdFilter(e.currentTarget.value);
            setPage(1);
          }}
          leftSection={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
          rightSection={
            requestIdFilter ? (
              <ActionIcon
                type="button"
                size="xs"
                variant="subtle"
                color="gray"
                aria-label={t.clearRequestIdFilter}
                onClick={() => {
                  setRequestIdFilter("");
                  setPage(1);
                }}
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </ActionIcon>
            ) : undefined
          }
          size="xs"
          w={{ base: "100%", sm: 230 }}
        />
      </Group>

      <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
        <Table.ScrollContainer minWidth={840}>
          <Table highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colJob}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colLaneCloud}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colStatus}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.auditColRequestId}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colArtifact}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {(data?.jobs || []).map((j) => (
                <Table.Tr key={j.id}>
                  <Table.Td style={{ whiteSpace: "nowrap" }}>
                    <Text ff="monospace" fw={600} size="xs">
                      {j.job_type}
                    </Text>
                  </Table.Td>
                  <Table.Td style={{ whiteSpace: "nowrap" }}>
                    <Text ff="monospace" size="xs" c="dimmed">
                      {j.queue_lane} · {j.cloud_provider}
                    </Text>
                  </Table.Td>
                  <Table.Td style={{ whiteSpace: "nowrap" }}>
                    <StatusBadge value={j.status} size="xs" />
                  </Table.Td>
                  <Table.Td style={{ whiteSpace: "nowrap" }}>
                    <RequestIdBadge
                      requestId={j.request_id}
                      emptyPlaceholder="—"
                      onTrace={(id) => navigate(adminAuditTracePath(id))}
                    />
                  </Table.Td>
                  <Table.Td>
                    <JobArtifactCell
                      summary={j.summary_json}
                      errorMessage={j.error_message}
                      canDownloadCsv={j.job_type === "export_orders" && j.status === "completed"}
                      onDownloadCsv={() => void downloadCsv(j.id)}
                    />
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={totalJobs}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />
    </Stack>
  );
}
