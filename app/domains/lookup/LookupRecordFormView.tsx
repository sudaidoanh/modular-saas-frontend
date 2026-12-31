import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { generateIdempotencyKey, isConflictError, lookupApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationsMap } from "~/core/schemas";
import { LocalizedFieldsInput } from "~/core/ui/LocalizedFieldsInput";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface LookupRecordFormViewProps {
  mode: "create" | "edit";
}

const DEFAULT_DETAILS_JSON = JSON.stringify({ issued_by: "Company Verification Office" }, null, 2);

const MONO_INPUT_STYLES = {
  input: {
    fontFamily: "var(--mantine-font-family-monospace)",
    fontSize: "var(--mantine-font-size-xs)",
  },
};

export function LookupRecordFormView({ mode }: LookupRecordFormViewProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [recordCode, setRecordCode] = useState("");
  const [category, setCategory] = useState("certificate");
  const [subjectName, setSubjectName] = useState("");
  const [statusBadge, setStatusBadge] = useState("verified");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [translations, setTranslations] = useState<TranslationsMap>({});
  const [feeDollars, setFeeDollars] = useState("3.50");
  const [detailsJson, setDetailsJson] = useState(DEFAULT_DETAILS_JSON);
  const [versionLock, setVersionLock] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("lookup-create")
  );
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  const resetCreateKey = () => {
    if (mode === "create") {
      setIdempotencyKey(generateIdempotencyKey("lookup-create"));
    }
  };

  const loadRecord = useCallback(async () => {
    if (!token || mode !== "edit" || !id) return;
    setLoading(true);
    setError("");
    setStaleConflict(false);
    try {
      const rec = await lookupApi.getRecordById(token, id);
      setRecordCode(rec.record_code);
      setCategory(rec.category);
      setSubjectName(rec.subject_name);
      setStatusBadge(rec.status_badge);
      setSummary(rec.summary);
      setDescription(rec.description || "");
      setTranslations(rec.translations ?? {});
      setFeeDollars((rec.query_fee_cents / 100).toFixed(2));
      setDetailsJson(JSON.stringify(rec.details, null, 2));
      setVersionLock(rec.version_lock);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load lookup record");
    } finally {
      setLoading(false);
    }
  }, [token, mode, id]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setStaleConflict(false);

    let parsedDetails: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(detailsJson || "{}");
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        setError("Details must be a valid JSON object");
        return;
      }
      parsedDetails = parsed as Record<string, unknown>;
    } catch {
      setError("Details must be valid JSON");
      return;
    }

    setSaving(true);
    const feeCents = Math.round(Number(feeDollars) * 100);

    try {
      if (mode === "create") {
        await lookupApi.createRecord(
          token,
          {
            record_code: recordCode.trim().toUpperCase(),
            category: category.trim(),
            subject_name: subjectName.trim(),
            status_badge: statusBadge.trim() || "verified",
            summary: summary.trim(),
            description: description.trim(),
            translations,
            details: parsedDetails,
            query_fee_cents: feeCents,
          },
          idempotencyKey
        );
        setIdempotencyKey(generateIdempotencyKey("lookup-create"));
      } else if (id) {
        await lookupApi.updateRecord(token, id, {
          category: category.trim(),
          subject_name: subjectName.trim(),
          status_badge: statusBadge.trim(),
          summary: summary.trim(),
          description: description.trim(),
          translations,
          query_fee_cents: feeCents,
          details: parsedDetails,
          version_lock: versionLock,
        });
      }
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_LOOKUP);
    } catch (err: unknown) {
      if (mode === "edit" && isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to save lookup record");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="lg" maw={672} mx="auto">
      <Group justify="space-between" align="flex-end" gap="sm" wrap="wrap">
        <Stack gap={6}>
          <Button
            component={Link}
            to={APP_ROUTES.ADMIN_LOOKUP}
            variant="subtle"
            color="gray"
            size="xs"
            w="fit-content"
            px={4}
            leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.backToList}
          </Button>
          <Title order={1} size="h2">
            {mode === "create" ? t.createLookupRecordTitle : t.editLookupRecordTitle}
          </Title>
        </Stack>
        {mode === "edit" && (
          <Group gap="xs">
            {recordCode && (
              <Badge variant="light" color="gray" radius="sm" ff="monospace">
                {recordCode}
              </Badge>
            )}
            <Badge
              data-testid="lookup-form-version"
              variant="light"
              color="teal"
              radius="sm"
              ff="monospace"
            >
              {t.versionLockLabel}: v{versionLock}
            </Badge>
          </Group>
        )}
      </Group>

      {staleConflict && <StaleVersionBanner onReload={loadRecord} reloading={loading} />}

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
      ) : (
        <Paper withBorder radius="md" p="lg" component="form" onSubmit={handleSubmit}>
          <Stack gap="md">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              {mode === "create" && (
                <TextInput
                  id="lookup-record-code"
                  name="record_code"
                  label={t.fieldRecordCode}
                  value={recordCode}
                  onChange={(e) => {
                    setRecordCode(e.currentTarget.value);
                    resetCreateKey();
                  }}
                  placeholder="CERT-2026-09"
                  required
                  withAsterisk={false}
                  size="xs"
                  styles={MONO_INPUT_STYLES}
                />
              )}

              <TextInput
                id="lookup-category"
                label={t.colCategory}
                value={category}
                onChange={(e) => {
                  setCategory(e.currentTarget.value);
                  resetCreateKey();
                }}
                placeholder="certificate / warranty"
                required
                withAsterisk={false}
                size="xs"
              />

              <TextInput
                id="lookup-status-badge"
                label={t.fieldStatusBadge}
                value={statusBadge}
                onChange={(e) => {
                  setStatusBadge(e.currentTarget.value);
                  resetCreateKey();
                }}
                placeholder="verified"
                required
                withAsterisk={false}
                size="xs"
                styles={MONO_INPUT_STYLES}
              />

              <TextInput
                id="lookup-query-fee"
                label={t.fieldQueryFeeUsd}
                type="number"
                step="0.01"
                min="0"
                value={feeDollars}
                onChange={(e) => {
                  setFeeDollars(e.currentTarget.value);
                  resetCreateKey();
                }}
                required
                withAsterisk={false}
                size="xs"
                styles={MONO_INPUT_STYLES}
              />
            </SimpleGrid>

            <TextInput
              id="lookup-subject-name"
              name="subject_name"
              label={t.fieldSubjectName}
              value={subjectName}
              onChange={(e) => {
                setSubjectName(e.currentTarget.value);
                resetCreateKey();
              }}
              placeholder="Authenticity Batch #99"
              required
              withAsterisk={false}
              size="xs"
            />

            <Textarea
              id="lookup-summary"
              name="summary"
              label={t.colSummary}
              rows={2}
              value={summary}
              onChange={(e) => {
                setSummary(e.currentTarget.value);
                resetCreateKey();
              }}
              placeholder="Public teaser summary shown before payment"
              required
              withAsterisk={false}
              size="xs"
            />

            <Textarea
              id="lookup-description"
              label={t.lookupDescriptionLabel}
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.currentTarget.value);
                resetCreateKey();
              }}
              placeholder="Detailed record description"
              size="xs"
            />

            <Textarea
              id="lookup-details-json"
              label={t.colDetailsJson}
              rows={4}
              value={detailsJson}
              onChange={(e) => {
                setDetailsJson(e.currentTarget.value);
                resetCreateKey();
              }}
              required
              withAsterisk={false}
              size="xs"
              styles={MONO_INPUT_STYLES}
            />

            <LocalizedFieldsInput
              value={translations}
              onChange={(next) => {
                setTranslations(next);
                resetCreateKey();
              }}
              fields={[
                { key: "subject_name", label: t.fieldSubjectName, placeholder: subjectName },
                { key: "summary", label: t.colSummary, placeholder: summary },
                {
                  key: "description",
                  label: t.lookupDescriptionLabel,
                  multiline: true,
                  placeholder: description,
                },
              ]}
            />

            <Divider />

            <Group justify="flex-end" gap="xs">
              <Button component={Link} to={APP_ROUTES.ADMIN_LOOKUP} variant="default" size="xs">
                {t.actionCancel}
              </Button>
              <Button
                type="submit"
                loading={saving}
                disabled={saving}
                data-testid="submit-lookup-form"
                size="xs"
              >
                {saving ? t.saving : mode === "create" ? t.lookupCreateRecord : t.actionSave}
              </Button>
            </Group>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
