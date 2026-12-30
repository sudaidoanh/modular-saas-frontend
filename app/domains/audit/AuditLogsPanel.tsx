import {
  Badge,
  Code,
  Group,
  NativeSelect,
  Paper,
  Stack,
  Table,
  Text,
  TextInput,
} from "@mantine/core";
import { Search } from "lucide-react";
import { AUDIT_ACTIONS, PAGINATION_LIMITS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { AuditLog } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface AuditLogsPanelProps {
  logs: AuditLog[];
  logsTotal: number;
  logsPage: number;
  logsPageSize: number;
  searchQuery: string;
  actionFilter: string;
  onSearchQueryChange: (value: string) => void;
  onActionFilterChange: (value: string) => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

export function AuditLogsPanel({
  logs,
  logsTotal,
  logsPage,
  logsPageSize,
  searchQuery,
  actionFilter,
  onSearchQueryChange,
  onActionFilterChange,
  onPageChange,
  onPageSizeChange,
}: AuditLogsPanelProps) {
  const { locale, t } = useLocale();

  return (
    <Stack gap="md">
      <Group gap="xs" wrap="wrap">
        <TextInput
          type="search"
          data-testid="audit-logs-search"
          aria-label={t.searchPlaceholder}
          placeholder={t.searchPlaceholder}
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.currentTarget.value)}
          leftSection={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
          size="xs"
          w={{ base: "100%", sm: 260 }}
        />
        <NativeSelect
          data-testid="audit-action-filter"
          aria-label={t.auditAllActions}
          value={actionFilter}
          onChange={(e) => onActionFilterChange(e.currentTarget.value)}
          size="xs"
          data={[
            { value: "", label: t.auditAllActions },
            ...AUDIT_ACTIONS.map((action) => ({ value: action, label: action })),
          ]}
        />
      </Group>

      <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
        <Table.ScrollContainer minWidth={880}>
          <Table highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colTimestamp}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.auditColAction}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colActor}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.auditColBranch}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.auditColResource}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.auditColMetadata}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {logs.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={6} py="xl">
                    <Text size="xs" c="dimmed" ta="center">
                      {t.auditNoLogs}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                logs.map((log) => {
                  const metaJson = JSON.stringify(log.metadata);
                  return (
                    <Table.Tr key={log.id}>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Text ff="monospace" size="11px" c="dimmed">
                          {formatLocalizedDateTime(log.created_at, locale)}
                        </Text>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Badge variant="light" color="teal" radius="sm" size="xs" ff="monospace">
                          {log.action}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Text fw={500} size="xs">
                          {log.actor_email}
                        </Text>
                        <StatusBadge value={log.actor_role} kind="role" size="xs" />
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Text size="xs">{log.branch_name || "—"}</Text>
                      </Table.Td>
                      <Table.Td>
                        <Text ff="monospace" size="11px" fw={600}>
                          {log.resource_type}
                        </Text>
                        <Text ff="monospace" size="11px" c="dimmed">
                          {log.resource_id}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Code
                          title={metaJson}
                          fz="11px"
                          style={{
                            display: "block",
                            maxWidth: 220,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {metaJson}
                        </Code>
                      </Table.Td>
                    </Table.Tr>
                  );
                })
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <PaginationBar
        page={logsPage}
        pageSize={logsPageSize}
        total={logsTotal}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </Stack>
  );
}
