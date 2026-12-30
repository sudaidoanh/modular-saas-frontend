import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Button,
  Center,
  Container,
  Divider,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { teamApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, ASSIGNABLE_ROLES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TeamMember } from "~/core/schemas";
import { StatusBadge, translateEnum } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function TeamMemberEditView() {
  const { memberId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [member, setMember] = useState<TeamMember | null>(null);
  const [role, setRole] = useState<string>(ASSIGNABLE_ROLES[1]);
  const [branchId, setBranchId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadMember = useCallback(async () => {
    if (!token || !memberId) return;
    setLoading(true);
    setError("");
    try {
      const record = await teamApi.getById(token, memberId);
      setMember(record);
      setRole(record.role);
      setBranchId(record.branch_id ?? "");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load team member");
    } finally {
      setLoading(false);
    }
  }, [token, memberId]);

  useEffect(() => {
    void loadMember();
  }, [loadMember]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !memberId) return;
    setSaving(true);
    setError("");
    try {
      await teamApi.update(token, memberId, {
        role,
        branch_id: branchId || null,
        clear_branch_scope: !branchId,
      });
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_TEAM);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update team member");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container size="sm" px={0}>
      <Stack gap="lg">
        <Stack gap={6}>
          <div>
            <Button
              component={Link}
              to={APP_ROUTES.ADMIN_TEAM}
              variant="subtle"
              color="gray"
              size="compact-xs"
              leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.backToList}
            </Button>
          </div>
          <Title order={1} size="h2">
            {t.editTeamMemberTitle}
          </Title>
        </Stack>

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
        ) : !member ? (
          <Paper withBorder radius="md" p="xl">
            <Center>
              <Text size="xs" c="dimmed">
                {t.recordNotFound}
              </Text>
            </Center>
          </Paper>
        ) : (
          <Paper withBorder radius="md" p="lg">
            <form onSubmit={handleSubmit}>
              <Stack gap="md">
                <Paper withBorder radius="md" p="sm">
                  <Group justify="space-between" wrap="wrap" gap="xs">
                    <div>
                      <Text size="sm" fw={600}>
                        {member.full_name}
                      </Text>
                      <Text size="xs" ff="monospace" c="dimmed">
                        {member.email}
                      </Text>
                    </div>
                    <StatusBadge value={member.role} kind="role" size="sm" />
                  </Group>
                </Paper>

                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <NativeSelect
                    id="member-edit-role"
                    label={t.colRole}
                    value={role}
                    onChange={(e) => setRole(e.currentTarget.value)}
                    data={ASSIGNABLE_ROLES.map((r) => ({
                      value: r,
                      label: translateEnum(r, t),
                    }))}
                  />

                  <NativeSelect
                    id="member-edit-branch"
                    label={t.branchScopeBadge}
                    value={branchId}
                    onChange={(e) => setBranchId(e.currentTarget.value)}
                    data={[
                      { value: "", label: t.teamScopeAllBranches },
                      ...dashboard.branches.map((branch) => ({
                        value: branch.id,
                        label: branch.name,
                      })),
                    ]}
                  />
                </SimpleGrid>

                <Divider />

                <Group justify="flex-end" gap="xs">
                  <Button component={Link} to={APP_ROUTES.ADMIN_TEAM} variant="default" size="xs">
                    {t.actionCancel}
                  </Button>
                  <Button
                    type="submit"
                    loading={saving}
                    disabled={saving}
                    data-testid="submit-team-member-edit"
                    size="xs"
                  >
                    {saving ? t.saving : t.actionSave}
                  </Button>
                </Group>
              </Stack>
            </form>
          </Paper>
        )}
      </Stack>
    </Container>
  );
}
