import React, { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import {
  Alert,
  Button,
  Container,
  Divider,
  Group,
  NativeSelect,
  Paper,
  PasswordInput,
  SimpleGrid,
  Stack,
  TextInput,
  Title,
} from "@mantine/core";
import { ArrowLeft, UserPlus } from "lucide-react";
import { generateIdempotencyKey, teamApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, ASSIGNABLE_ROLES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import { translateEnum } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function TeamInviteView() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<string>(ASSIGNABLE_ROLES[1]);
  const [branchId, setBranchId] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey("team-invite"));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const resetInviteKey = () => {
    setIdempotencyKey(generateIdempotencyKey("team-invite"));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError("");
    try {
      await teamApi.invite(
        token,
        {
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          role,
          branch_id: branchId || null,
        },
        idempotencyKey
      );
      setIdempotencyKey(generateIdempotencyKey("team-invite"));
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_TEAM);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to invite team member");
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
            {t.inviteTeamMemberTitle}
          </Title>
        </Stack>

        {error && (
          <Alert color="red" variant="light" radius="md">
            {error}
          </Alert>
        )}

        <Paper withBorder radius="md" p="lg">
          <form onSubmit={handleSubmit}>
            <Stack gap="md">
              <TextInput
                id="invite-full-name"
                name="full_name"
                label={t.fieldFullName}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.currentTarget.value);
                  resetInviteKey();
                }}
                placeholder="Linh Pham"
                required
                withAsterisk={false}
              />

              <TextInput
                id="invite-email"
                name="email"
                type="email"
                label={t.emailLabel}
                value={email}
                onChange={(e) => {
                  setEmail(e.currentTarget.value);
                  resetInviteKey();
                }}
                placeholder="staff@company.dev"
                required
                withAsterisk={false}
              />

              <PasswordInput
                id="invite-password"
                name="password"
                label={t.passwordLabel}
                value={password}
                onChange={(e) => {
                  setPassword(e.currentTarget.value);
                  resetInviteKey();
                }}
                placeholder="••••••••"
                required
                withAsterisk={false}
                minLength={8}
              />

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <NativeSelect
                  id="invite-role"
                  label={t.colRole}
                  value={role}
                  onChange={(e) => {
                    setRole(e.currentTarget.value);
                    resetInviteKey();
                  }}
                  data={ASSIGNABLE_ROLES.map((r) => ({
                    value: r,
                    label: translateEnum(r, t),
                  }))}
                />

                <NativeSelect
                  id="invite-branch"
                  label={t.branchScopeBadge}
                  value={branchId}
                  onChange={(e) => {
                    setBranchId(e.currentTarget.value);
                    resetInviteKey();
                  }}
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
                  data-testid="submit-team-invite"
                  size="xs"
                  leftSection={<UserPlus className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {saving ? t.saving : t.teamInviteMember}
                </Button>
              </Group>
            </Stack>
          </form>
        </Paper>
      </Stack>
    </Container>
  );
}
