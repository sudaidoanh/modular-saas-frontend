import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Alert, Badge, Button, Group, Paper, Stack, Table, Text, Title } from "@mantine/core";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { lookupApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  CRUD_ROUTES,
  PAGINATION,
  PAGINATION_LIMITS,
  PERMISSIONS,
  adminLookupDetailPath,
  adminLookupEditPath,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { LookupAdminRecord } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { StatusBadge } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function LookupAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.LOOKUP_MANAGE);

  const [records, setRecords] = useState<LookupAdminRecord[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [deleteTarget, setDeleteTarget] = useState<LookupAdminRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token || !canManage) return;
    const res = await lookupApi.listAdminPaginated(token, { page, pageSize });
    setRecords(res.items);
    setTotalRecords(res.total);
  }, [token, canManage, page, pageSize]);

  useEffect(() => {
    if (!canManage) return;
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [canManage, load]);

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError("");
    try {
      await lookupApi.deleteRecord(token, deleteTarget.id);
      setDeleteTarget(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete lookup record");
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
        <div>
          <Title order={1} size="h2">
            {t.lookupAdminTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.lookupAdminSubtitle}
          </Text>
        </div>
        {canManage && (
          <Button
            component={Link}
            to={CRUD_ROUTES.ADMIN_LOOKUP_NEW}
            data-testid="new-lookup-link"
            size="xs"
            leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.newLookupRecordBtn}
          </Button>
        )}
      </Group>

      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}

      <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
        <Table.ScrollContainer minWidth={820}>
          <Table highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colCode}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colSubject}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colCategory}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colStatus}</Table.Th>
                <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                  {t.colQueryFee}
                </Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colVersion}</Table.Th>
                <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                  {t.colActions}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {records.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={7} py="xl">
                    <Text size="xs" c="dimmed" ta="center">
                      No lookup records published yet.
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                records.map((rec) => {
                  const isBusy = busyId === rec.id;

                  return (
                    <Table.Tr key={rec.id} data-testid={`lookup-row-${rec.id}`}>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Text ff="monospace" fw={700} size="xs" c="teal">
                          {rec.record_code}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Text fw={600} size="xs">
                          {rec.subject_name}
                        </Text>
                        <Text size="11px" c="dimmed" lineClamp={1} maw={260}>
                          {rec.summary}
                        </Text>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Badge variant="light" color="gray" radius="sm" size="xs" ff="monospace">
                          {rec.category}
                        </Badge>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <span data-testid={`lookup-status-${rec.id}`}>
                          <StatusBadge value={rec.status_badge} size="xs" />
                        </span>
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                        <Text ff="monospace" fw={600} size="xs">
                          {formatMoney(rec.query_fee_cents)}
                        </Text>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Badge
                          data-testid={`lookup-version-${rec.id}`}
                          variant="light"
                          color="teal"
                          radius="sm"
                          size="xs"
                          ff="monospace"
                        >
                          v{rec.version_lock}
                        </Badge>
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                        <Group gap={6} justify="flex-end" wrap="nowrap">
                          <Button
                            component={Link}
                            to={adminLookupDetailPath(rec.id)}
                            data-testid={`view-lookup-${rec.id}`}
                            variant="default"
                            size="compact-xs"
                            leftSection={<Eye className="h-3 w-3" aria-hidden="true" />}
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {t.viewDetail}
                          </Button>
                          {canManage && (
                            <>
                              <Button
                                component={Link}
                                to={adminLookupEditPath(rec.id)}
                                data-testid={`edit-lookup-${rec.id}`}
                                variant="default"
                                size="compact-xs"
                                leftSection={<Pencil className="h-3 w-3" aria-hidden="true" />}
                                style={{ whiteSpace: "nowrap" }}
                              >
                                {t.editRecord}
                              </Button>
                              <Button
                                type="button"
                                data-testid={`delete-lookup-${rec.id}`}
                                aria-label={`Delete lookup record ${rec.record_code}`}
                                variant="light"
                                color="red"
                                size="compact-xs"
                                disabled={isBusy}
                                loading={isBusy}
                                leftSection={<Trash2 className="h-3 w-3" aria-hidden="true" />}
                                style={{ whiteSpace: "nowrap" }}
                                onClick={() => setDeleteTarget(rec)}
                              >
                                {t.actionDelete}
                              </Button>
                            </>
                          )}
                        </Group>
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
        page={page}
        pageSize={pageSize}
        total={totalRecords}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      <ConfirmDangerModal
        open={deleteTarget !== null}
        variant="danger"
        title={t.dangerDeleteTitle}
        description={
          deleteTarget
            ? `${deleteTarget.record_code} — ${deleteTarget.subject_name}. ${t.dangerDeleteDesc}`
            : ""
        }
        confirmLabel={t.actionDelete}
        loading={busyId !== null}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Stack>
  );
}
