import {
  Badge,
  Button,
  Code,
  Group,
  Paper,
  ScrollArea,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Title,
} from "@mantine/core";
import { Database, Lock, RefreshCw, ScrollText } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TraceDataResponse, TraceLogsResponse } from "~/core/schemas";

interface MaintenanceInspectorPanelProps {
  activeModule: string | null;
  inspectorTab: "data" | "logs";
  loading: boolean;
  traceData: TraceDataResponse | null;
  traceLogs: TraceLogsResponse | null;
  onTabChange: (tab: "data" | "logs") => void;
  onRefresh: () => void;
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function MaintenanceInspectorPanel({
  activeModule,
  inspectorTab,
  loading,
  traceData,
  traceLogs,
  onTabChange,
  onRefresh,
}: MaintenanceInspectorPanelProps) {
  const { t } = useLocale();
  const isReadOnlyVerified =
    inspectorTab === "data"
      ? Boolean(traceData?.read_only_transaction)
      : Boolean(traceLogs?.read_only_transaction);

  return (
    <Paper
      component="section"
      withBorder
      radius="md"
      p="lg"
      data-testid="maintenance-inspector-panel"
    >
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
          <div>
            <Group gap="xs" wrap="wrap">
              <Title order={2} size="h5">
                {t.maintInspectorTitle}
                {activeModule ? ` — ${activeModule}` : ""}
              </Title>
              {isReadOnlyVerified && (
                <Badge
                  data-testid="readonly-tx-proof-badge"
                  variant="light"
                  color="teal"
                  radius="xl"
                  size="xs"
                  ff="monospace"
                  leftSection={<Lock className="h-3 w-3" aria-hidden="true" />}
                >
                  {t.maintInspectorBadge}
                </Badge>
              )}
            </Group>
            {isReadOnlyVerified && (
              <Text size="xs" c="teal" mt={4}>
                {t.maintInspectorReadOnlyProof}
              </Text>
            )}
          </div>

          {activeModule && (
            <Button
              type="button"
              variant="default"
              size="xs"
              disabled={loading}
              onClick={onRefresh}
              leftSection={
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              }
            >
              {t.refresh}
            </Button>
          )}
        </Group>

        {!activeModule ? (
          <Paper withBorder radius="md" p="lg" style={{ borderStyle: "dashed" }}>
            <Text size="xs" c="dimmed" ta="center">
              {t.maintInspectorSelectPrompt}
            </Text>
          </Paper>
        ) : (
          <Tabs
            keepMounted={false}
            value={inspectorTab}
            onChange={(val) => {
              if (val === "data" || val === "logs") {
                onTabChange(val);
              }
            }}
          >
            <Tabs.List mb="md">
              <Tabs.Tab
                value="data"
                data-testid="inspector-tab-data"
                leftSection={<Database className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.maintInspectorTabData}
              </Tabs.Tab>
              <Tabs.Tab
                value="logs"
                data-testid="inspector-tab-logs"
                leftSection={<ScrollText className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.maintInspectorTabLogs}
              </Tabs.Tab>
            </Tabs.List>

            {loading ? (
              <Text size="xs" c="dimmed" py="md">
                {t.loadingRecord}
              </Text>
            ) : (
              <>
                <Tabs.Panel value="data">
                  <Stack gap="sm" data-testid="inspector-data-view">
                    {(traceData?.tables ?? []).map((table) => {
                      const columns = Array.from(
                        new Set(table.sample_rows.flatMap((row) => Object.keys(row)))
                      );
                      return (
                        <Paper
                          key={table.table_name}
                          withBorder
                          radius="md"
                          p="sm"
                          data-testid={`trace-table-${table.table_name}`}
                        >
                          <Group justify="space-between" mb="xs">
                            <Text ff="monospace" size="xs" fw={700}>
                              {table.table_name}
                            </Text>
                            <Badge variant="default" radius="sm" size="xs" ff="monospace">
                              {table.row_count} {t.maintInspectorRowsLabel}
                            </Badge>
                          </Group>
                          {table.sample_rows.length === 0 ? (
                            <Text size="xs" c="dimmed">
                              {t.maintInspectorEmptyRows}
                            </Text>
                          ) : (
                            <Table.ScrollContainer minWidth={620}>
                              <Table
                                striped
                                highlightOnHover
                                verticalSpacing="xs"
                                horizontalSpacing="sm"
                                fz="xs"
                              >
                                <Table.Thead>
                                  <Table.Tr>
                                    {columns.map((col) => (
                                      <Table.Th
                                        key={col}
                                        ff="monospace"
                                        style={{ whiteSpace: "nowrap" }}
                                      >
                                        {col}
                                      </Table.Th>
                                    ))}
                                  </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                  {table.sample_rows.map((row, idx) => (
                                    <Table.Tr key={`${table.table_name}-${idx}`}>
                                      {columns.map((col) => (
                                        <Table.Td key={col} style={{ whiteSpace: "nowrap" }}>
                                          <Text ff="monospace" size="11px">
                                            {formatCellValue(row[col])}
                                          </Text>
                                        </Table.Td>
                                      ))}
                                    </Table.Tr>
                                  ))}
                                </Table.Tbody>
                              </Table>
                            </Table.ScrollContainer>
                          )}
                        </Paper>
                      );
                    })}
                  </Stack>
                </Tabs.Panel>

                <Tabs.Panel value="logs">
                  <SimpleGrid
                    cols={{ base: 1, lg: 2 }}
                    spacing="md"
                    data-testid="inspector-logs-view"
                  >
                    <Paper withBorder radius="md" p="sm">
                      <Title order={3} size="xs" mb="xs">
                        {t.maintInspectorAuditLogsHeading} ({traceLogs?.audit_logs.length ?? 0})
                      </Title>
                      {!traceLogs || traceLogs.audit_logs.length === 0 ? (
                        <Text size="xs" c="dimmed">
                          {t.maintInspectorNoLogs}
                        </Text>
                      ) : (
                        <ScrollArea.Autosize mah={260}>
                          <Code block fz="11px">
                            {JSON.stringify(traceLogs.audit_logs, null, 2)}
                          </Code>
                        </ScrollArea.Autosize>
                      )}
                    </Paper>
                    <Paper withBorder radius="md" p="sm">
                      <Title order={3} size="xs" mb="xs">
                        {t.maintInspectorOutboxHeading} ({traceLogs?.outbox_events.length ?? 0})
                      </Title>
                      {!traceLogs || traceLogs.outbox_events.length === 0 ? (
                        <Text size="xs" c="dimmed">
                          {t.maintInspectorNoLogs}
                        </Text>
                      ) : (
                        <ScrollArea.Autosize mah={260}>
                          <Code block fz="11px">
                            {JSON.stringify(traceLogs.outbox_events, null, 2)}
                          </Code>
                        </ScrollArea.Autosize>
                      )}
                    </Paper>
                  </SimpleGrid>
                </Tabs.Panel>
              </>
            )}
          </Tabs>
        )}
      </Stack>
    </Paper>
  );
}
