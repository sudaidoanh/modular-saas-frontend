import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { Archive, Building2, Eye, MapPin, Pencil, Plus } from "lucide-react";
import { branchesApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  CRUD_ROUTES,
  PAGINATION,
  PAGINATION_LIMITS,
  PERMISSIONS,
  adminBranchDetailPath,
  adminBranchEditPath,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { StatusBadge } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BranchesAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.BRANCHES_MANAGE);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [totalBranches, setTotalBranches] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [archiveTarget, setArchiveTarget] = useState<Branch | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    const res = await branchesApi.listPaginated(token, { page, pageSize });
    setBranches(res.items);
    setTotalBranches(res.total);
  }, [token, page, pageSize]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function confirmArchive() {
    if (!token || !archiveTarget) return;
    setArchiving(true);
    setError("");
    try {
      await branchesApi.archive(token, archiveTarget.id);
      setArchiveTarget(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to archive branch");
      setArchiveTarget(null);
    } finally {
      setArchiving(false);
    }
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
        <Stack gap={2}>
          <Title order={1} size="h2">
            {t.branchesTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.branchesSubtitle}
          </Text>
        </Stack>

        <Group gap="xs" wrap="wrap">
          <Paper withBorder radius="md" px="sm" py={6}>
            <Group gap={6} wrap="nowrap">
              <Text size="xs" c="dimmed">
                {t.billingQuotaLabel}:
              </Text>
              <Text size="xs" ff="monospace" fw={600}>
                {totalBranches} / {dashboard.company.max_branches}
              </Text>
              <StatusBadge value={dashboard.company.plan_code} kind="plan" size="xs" />
            </Group>
          </Paper>

          {canManage && (
            <Button
              component={Link}
              to={CRUD_ROUTES.ADMIN_BRANCH_NEW}
              data-testid="new-branch-link"
              size="xs"
              leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.newBranchBtn}
            </Button>
          )}
        </Group>
      </Group>

      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
        {branches.map((branch) => (
          <Card
            key={branch.id}
            withBorder
            radius="md"
            padding="lg"
            data-testid={`branch-card-${branch.id}`}
            style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}
          >
            <Stack gap="xs">
              <Group justify="space-between" gap="xs" wrap="wrap">
                <Text ff="monospace" size="xs" fw={700} c="teal">
                  {branch.code}
                </Text>
                <Group gap={6} wrap="wrap">
                  <Badge variant="light" color="gray" size="xs" ff="monospace">
                    v{branch.version_lock}
                  </Badge>
                  <span data-testid={`branch-status-${branch.id}`}>
                    <StatusBadge value={branch.is_active ? "active" : "archived"} size="xs" />
                  </span>
                  {branch.is_headquarters && (
                    <Badge variant="filled" color="dark" size="xs" ff="monospace">
                      HQ
                    </Badge>
                  )}
                </Group>
              </Group>

              <Group gap={6} wrap="nowrap" mt={4}>
                <Building2 className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                <Text fw={600} size="sm" truncate>
                  {branch.name}
                </Text>
              </Group>

              <Group gap={6} wrap="nowrap" align="flex-start">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                <Text size="xs" c="dimmed">
                  {branch.city} — {branch.address}
                </Text>
              </Group>

              <Text size="xs" c="dimmed">
                {t.colManager}: {branch.manager_name || "—"}
              </Text>
            </Stack>

            <div>
              <Divider my="sm" />
              <Group gap="xs" wrap="wrap">
                <Button
                  component={Link}
                  to={adminBranchDetailPath(branch.id)}
                  data-testid={`view-branch-${branch.id}`}
                  variant="default"
                  size="compact-xs"
                  leftSection={<Eye className="h-3 w-3" aria-hidden="true" />}
                >
                  {t.viewDetail}
                </Button>
                {canManage && (
                  <>
                    <Button
                      component={Link}
                      to={adminBranchEditPath(branch.id)}
                      data-testid={`edit-branch-${branch.id}`}
                      variant="default"
                      size="compact-xs"
                      leftSection={<Pencil className="h-3 w-3" aria-hidden="true" />}
                    >
                      {t.actionEdit}
                    </Button>
                    {!branch.is_headquarters && branch.is_active && (
                      <Button
                        type="button"
                        data-testid={`archive-branch-${branch.id}`}
                        variant="light"
                        color="orange"
                        size="compact-xs"
                        leftSection={<Archive className="h-3 w-3" aria-hidden="true" />}
                        onClick={() => setArchiveTarget(branch)}
                      >
                        {t.actionArchive}
                      </Button>
                    )}
                  </>
                )}
              </Group>
            </div>
          </Card>
        ))}
      </SimpleGrid>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={totalBranches}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      <ConfirmDangerModal
        open={archiveTarget !== null}
        variant="warning"
        title={t.dangerArchiveTitle}
        description={
          archiveTarget
            ? `${archiveTarget.name} (${archiveTarget.code}) — ${t.dangerArchiveDesc}`
            : ""
        }
        confirmLabel={t.actionArchive}
        loading={archiving}
        onConfirm={confirmArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </Stack>
  );
}
