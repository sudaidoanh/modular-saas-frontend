import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { Alert, Badge, Button, Code, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { ArrowLeft, Pencil, SearchCheck, Trash2 } from "lucide-react";
import { lookupApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, PERMISSIONS, adminLookupEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { LookupAdminRecord } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";
import { TranslationsPreviewCard } from "~/core/ui/TranslationsPreviewCard";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function LookupRecordDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.LOOKUP_MANAGE);

  const [record, setRecord] = useState<LookupAdminRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadRecord = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setRecord(await lookupApi.getRecordById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load lookup record");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  async function confirmDelete() {
    if (!token || !record) return;
    setDeleting(true);
    setError("");
    try {
      await lookupApi.deleteRecord(token, record.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_LOOKUP);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete lookup record");
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Stack gap="lg" maw={768} mx="auto">
      <Group justify="space-between" align="center" gap="sm" wrap="wrap">
        <Button
          component={Link}
          to={APP_ROUTES.ADMIN_LOOKUP}
          variant="subtle"
          color="gray"
          size="xs"
          leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t.backToList}
        </Button>

        {record && canManage && (
          <Group gap="xs" wrap="nowrap">
            <Button
              component={Link}
              to={adminLookupEditPath(record.id)}
              data-testid="detail-edit-lookup"
              variant="default"
              size="xs"
              leftSection={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.editRecord}
            </Button>
            <Button
              type="button"
              data-testid="detail-delete-lookup"
              variant="light"
              color="red"
              size="xs"
              leftSection={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => setConfirmOpen(true)}
            >
              {t.actionDelete}
            </Button>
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
          <Text size="xs" c="dimmed" ta="center">
            {t.loadingRecord}
          </Text>
        </Paper>
      ) : !record ? (
        <Paper withBorder radius="md" p="xl">
          <Text size="xs" c="dimmed" ta="center">
            {t.recordNotFound}
          </Text>
        </Paper>
      ) : (
        <Paper withBorder radius="md" p="lg">
          <Stack gap="md">
            <Group gap="xs" wrap="wrap">
              <Badge variant="light" color="teal" radius="sm" ff="monospace">
                {record.record_code}
              </Badge>
              <Badge variant="light" color="gray" radius="sm" ff="monospace">
                {record.category}
              </Badge>
              <StatusBadge value={record.status_badge} size="sm" />
              <Badge
                data-testid="lookup-detail-version"
                variant="light"
                color="teal"
                radius="sm"
                ff="monospace"
              >
                {t.versionLockLabel}: v{record.version_lock}
              </Badge>
            </Group>

            <Group justify="space-between" align="center" gap="sm" wrap="wrap">
              <Group gap="xs" wrap="nowrap">
                <SearchCheck className="h-6 w-6 shrink-0 text-teal-600" aria-hidden="true" />
                <Title order={1} size="h2">
                  {record.translations?.[locale]?.subject_name?.trim() || record.subject_name}
                </Title>
              </Group>
              <Badge size="lg" variant="default" radius="md" ff="monospace">
                {formatMoney(record.query_fee_cents)}
              </Badge>
            </Group>

            <Text size="sm" lh={1.6}>
              {record.translations?.[locale]?.summary?.trim() || record.summary}
            </Text>

            {(record.translations?.[locale]?.description?.trim() || record.description) && (
              <Paper withBorder radius="md" p="md">
                <Text size="11px" fw={600} tt="uppercase" c="dimmed" mb={4}>
                  {t.lookupDescriptionLabel}
                </Text>
                <Text size="sm" lh={1.6} style={{ whiteSpace: "pre-wrap" }}>
                  {record.translations?.[locale]?.description?.trim() || record.description}
                </Text>
              </Paper>
            )}

            <Stack gap={6}>
              <Text size="xs" fw={600} tt="uppercase" c="dimmed">
                {t.colDetailsJson}
              </Text>
              <Code block data-testid="lookup-detail-json" fz="xs">
                {JSON.stringify(record.details, null, 2)}
              </Code>
            </Stack>

            <TranslationsPreviewCard
              translations={record.translations}
              fields={[
                { key: "subject_name", label: t.fieldSubjectName },
                { key: "summary", label: t.colSummary },
                { key: "description", label: t.lookupDescriptionLabel },
              ]}
            />

            <Text ff="monospace" size="11px" c="dimmed">
              {t.colCreatedAt}: {formatLocalizedDateTime(record.created_at, locale)}
            </Text>
          </Stack>
        </Paper>
      )}

      <ConfirmDangerModal
        open={confirmOpen}
        variant="danger"
        title={t.dangerDeleteTitle}
        description={
          record ? `${record.record_code} — ${record.subject_name}. ${t.dangerDeleteDesc}` : ""
        }
        confirmLabel={t.actionDelete}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </Stack>
  );
}
