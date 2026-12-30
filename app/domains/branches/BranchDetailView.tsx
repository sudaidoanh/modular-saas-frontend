import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Center,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { Archive, ArrowLeft, Building2, MapPin, Pencil } from "lucide-react";
import { branchesApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, PERMISSIONS, adminBranchEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";
import { TranslationsPreviewCard } from "~/core/ui/TranslationsPreviewCard";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BranchDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.BRANCHES_MANAGE);

  const [branch, setBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const loadBranch = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setBranch(await branchesApi.getById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load branch");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadBranch();
  }, [loadBranch]);

  async function confirmArchive() {
    if (!token || !branch) return;
    setArchiving(true);
    setError("");
    try {
      await branchesApi.archive(token, branch.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_BRANCHES);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to archive branch");
      setConfirmOpen(false);
    } finally {
      setArchiving(false);
    }
  }

  return (
    <Container size="md" px={0}>
      <Stack gap="lg">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Button
            component={Link}
            to={APP_ROUTES.ADMIN_BRANCHES}
            variant="subtle"
            color="gray"
            size="xs"
            leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.backToList}
          </Button>

          {branch && canManage && (
            <Group gap="xs" wrap="wrap">
              <Button
                component={Link}
                to={adminBranchEditPath(branch.id)}
                data-testid="detail-edit-branch"
                variant="default"
                size="xs"
                leftSection={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.editRecord}
              </Button>
              {!branch.is_headquarters && branch.is_active && (
                <Button
                  type="button"
                  data-testid="detail-archive-branch"
                  variant="light"
                  color="orange"
                  size="xs"
                  leftSection={<Archive className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => setConfirmOpen(true)}
                >
                  {t.actionArchive}
                </Button>
              )}
            </Group>
          )}
        </Group>

        {error && (
          <Alert color="red" variant="light" radius="md">
            {error}
          </Alert>
        )}

        {loading ? (
          <Paper withBorder radius="md" p="xl">
            <Center>
              <Text size="xs" c="dimmed">
                {t.loadingRecord}
              </Text>
            </Center>
          </Paper>
        ) : !branch ? (
          <Paper withBorder radius="md" p="xl">
            <Center>
              <Text size="xs" c="dimmed">
                {t.recordNotFound}
              </Text>
            </Center>
          </Paper>
        ) : (
          <Paper withBorder radius="md" p="lg">
            <Stack gap="md">
              <Group gap="xs" wrap="wrap">
                <Badge variant="light" color="gray" ff="monospace" size="sm">
                  {branch.code}
                </Badge>
                <Badge
                  data-testid="branch-detail-version"
                  variant="light"
                  color="teal"
                  ff="monospace"
                  size="sm"
                >
                  {t.versionLockLabel}: v{branch.version_lock}
                </Badge>
                <StatusBadge value={branch.is_active ? "active" : "archived"} size="sm" />
                {branch.is_headquarters && (
                  <Badge variant="filled" color="dark" ff="monospace" size="sm">
                    HQ
                  </Badge>
                )}
              </Group>

              <Group gap="xs" align="center" wrap="nowrap">
                <Building2 className="h-6 w-6 shrink-0 opacity-60" aria-hidden="true" />
                <Title order={1} size="h2">
                  {branch.translations?.[locale]?.name?.trim() || branch.name}
                </Title>
              </Group>

              {(branch.translations?.[locale]?.description?.trim() || branch.description) && (
                <Text size="sm" lh={1.6} style={{ whiteSpace: "pre-wrap" }}>
                  {branch.translations?.[locale]?.description?.trim() || branch.description}
                </Text>
              )}

              <Paper withBorder radius="md" p="md">
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" component="dl" m={0}>
                  <div>
                    <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                      {t.cityLabel}
                    </Text>
                    <Group component="dd" m={0} mt={4} gap={4} wrap="nowrap">
                      <MapPin className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                      <Text size="sm" fw={500}>
                        {branch.city}
                      </Text>
                    </Group>
                  </div>
                  <div>
                    <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                      {t.colAddress}
                    </Text>
                    <Text component="dd" m={0} mt={4} size="sm" fw={500}>
                      {branch.translations?.[locale]?.address?.trim() || branch.address}
                    </Text>
                  </div>
                  <div>
                    <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                      {t.colManager}
                    </Text>
                    <Text component="dd" m={0} mt={4} size="sm" fw={500}>
                      {branch.manager_name || "—"}
                    </Text>
                  </div>
                  <div>
                    <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                      {t.colCreatedAt}
                    </Text>
                    <Text component="dd" m={0} mt={4} size="xs" ff="monospace">
                      {formatLocalizedDateTime(branch.created_at, locale)}
                    </Text>
                  </div>
                </SimpleGrid>
              </Paper>

              <TranslationsPreviewCard
                translations={branch.translations}
                fields={[
                  { key: "name", label: t.fieldBranchName },
                  { key: "description", label: t.branchDescriptionLabel },
                  { key: "address", label: t.fieldStreetAddress },
                ]}
              />
            </Stack>
          </Paper>
        )}

        <ConfirmDangerModal
          open={confirmOpen}
          variant="warning"
          title={t.dangerArchiveTitle}
          description={branch ? `${branch.name} (${branch.code}) — ${t.dangerArchiveDesc}` : ""}
          confirmLabel={t.actionArchive}
          loading={archiving}
          onConfirm={confirmArchive}
          onCancel={() => setConfirmOpen(false)}
        />
      </Stack>
    </Container>
  );
}
