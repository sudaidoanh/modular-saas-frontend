import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import { isolationApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { IsolationProof } from "~/core/schemas";

export function IsolationProofCard({ proof }: { proof: IsolationProof }) {
  const { t } = useLocale();
  const tableCount = proof.layer_3_force_rls.tables.length;
  const layer3Title = t.layer3Rls.replace(/\b23\b/, String(tableCount));

  return (
    <Stack gap="md">
      <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
        <Card withBorder radius="md" p="md">
          <Group justify="space-between" align="center" mb="xs">
            <Text ff="monospace" size="xs" fw={600} c="dimmed">
              {t.layer1Schema}
            </Text>
            {proof.layer_1_schema.passed ? (
              <CheckCircle2 className="h-5 w-5 text-teal-600" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-red-600" aria-hidden="true" />
            )}
          </Group>
          <Text ff="monospace" size="sm" fw={700}>
            {proof.layer_1_schema.schema_name}
          </Text>
          <Text ff="monospace" size="xs" c="dimmed" mt={4}>
            search_path: {proof.layer_1_schema.active_search_path}
          </Text>
        </Card>

        <Card withBorder radius="md" p="md">
          <Group justify="space-between" align="center" mb="xs">
            <Text ff="monospace" size="xs" fw={600} c="dimmed">
              {t.layer2Role}
            </Text>
            {proof.layer_2_db_role.passed ? (
              <CheckCircle2 className="h-5 w-5 text-teal-600" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-red-600" aria-hidden="true" />
            )}
          </Group>
          <Text ff="monospace" size="sm" fw={700}>
            {proof.layer_2_db_role.current_user}
          </Text>
          <Text ff="monospace" size="xs" c="dimmed" mt={4}>
            rolsuper={String(proof.layer_2_db_role.rolsuper)} · rolbypassrls=
            {String(proof.layer_2_db_role.rolbypassrls)}
          </Text>
        </Card>

        <Card withBorder radius="md" p="md">
          <Group justify="space-between" align="center" mb="xs">
            <Text ff="monospace" size="xs" fw={600} c="dimmed">
              {layer3Title}
            </Text>
            {proof.layer_3_force_rls.passed ? (
              <CheckCircle2 className="h-5 w-5 text-teal-600" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-red-600" aria-hidden="true" />
            )}
          </Group>
          <Stack gap={4}>
            <Text size="xs">
              {t.isolationOwnBranches}:{" "}
              <strong>{proof.layer_3_force_rls.own_company_visible_branches}</strong>
            </Text>
            <Text size="xs" c="teal">
              {t.isolationSpoofedSelect}:{" "}
              <strong>
                {proof.layer_3_force_rls.spoofed_company_visible_branches}{" "}
                {t.maintInspectorRowsLabel}
              </strong>
            </Text>
            <Text size="xs" c="teal">
              {t.isolationCrossInsertBlocked}:{" "}
              <strong>{String(proof.layer_3_force_rls.cross_company_write_blocked)}</strong>
            </Text>
          </Stack>
        </Card>
      </SimpleGrid>

      <Card withBorder radius="md" p="md">
        <Title order={2} size="sm" mb="sm">
          {t.rlsAuditTitle} ({tableCount})
        </Title>
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="xs">
          {proof.layer_3_force_rls.tables.map((tbl) => (
            <Paper key={tbl.table_name} withBorder radius="sm" px="sm" py="xs">
              <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
                <Text ff="monospace" size="xs" truncate title={tbl.table_name}>
                  {tbl.table_name}
                </Text>
                <Badge
                  variant="light"
                  color={tbl.rls_forced ? "teal" : "red"}
                  radius="sm"
                  size="xs"
                  style={{ flexShrink: 0 }}
                >
                  {tbl.rls_forced ? t.isolationForcedBadge : "OFF"}
                </Badge>
              </Group>
            </Paper>
          ))}
        </SimpleGrid>
      </Card>
    </Stack>
  );
}

export function IsolationProofView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const [proof, setProof] = useState<IsolationProof | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);

  const runCheck = useCallback(async () => {
    if (!token) return;
    setRunning(true);
    setError("");
    try {
      setProof(await isolationApi.proof(token));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Isolation check failed");
    } finally {
      setRunning(false);
    }
  }, [token]);

  useEffect(() => {
    void runCheck();
  }, [runCheck]);

  const subtitle =
    proof !== null
      ? t.isolationSubtitle.replace(/\b23\b/, String(proof.layer_3_force_rls.tables.length))
      : t.isolationSubtitle;

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
        <div>
          <Title order={1} size="h2">
            {t.isolationTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {subtitle}
          </Text>
        </div>
        <Button
          type="button"
          size="xs"
          loading={running}
          disabled={running}
          leftSection={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={runCheck}
        >
          {t.rerunProbe}
        </Button>
      </Group>

      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}
      {proof && <IsolationProofCard proof={proof} />}
    </Stack>
  );
}
