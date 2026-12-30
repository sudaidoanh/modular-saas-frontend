import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Alert, Button, Group, Stack, Text, Title } from "@mantine/core";
import { ShieldAlert, UserPlus } from "lucide-react";
import { authApi, teamApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { CRUD_ROUTES, PAGINATION, PAGINATION_LIMITS, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TeamMember } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { translateEnum } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { TeamMembersTable } from "./TeamMembersTable";
import { TeamPasswordCard } from "./TeamPasswordCard";

export function TeamAdminView() {
  const { user, token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManageTeam = dashboard.actor.permissions.includes(PERMISSIONS.TEAM_MANAGE);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [totalMembers, setTotalMembers] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<TeamMember | null>(null);
  const [teamError, setTeamError] = useState("");
  const [teamMsg, setTeamMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const branchNameById = useMemo(
    () => new Map(dashboard.branches.map((branch) => [branch.id, branch.name])),
    [dashboard.branches]
  );

  const loadMembers = useCallback(async () => {
    if (!token || !canManageTeam) return;
    setTeamError("");
    const res = await teamApi.listPaginated(token, { page, pageSize });
    setMembers(
      res.items.map((m) => ({
        ...m,
        is_active: m.is_active ?? true,
      }))
    );
    setTotalMembers(res.total);
  }, [token, canManageTeam, page, pageSize]);

  useEffect(() => {
    if (!canManageTeam) return;
    loadMembers().catch((e: unknown) =>
      setTeamError(e instanceof Error ? e.message : "Failed to load team members")
    );
  }, [canManageTeam, loadMembers]);

  async function confirmRevokeMember() {
    if (!token || !revokeTarget || revokeTarget.user_id === user?.id) return;
    setBusyUserId(revokeTarget.user_id);
    setTeamError("");
    setTeamMsg("");
    try {
      await teamApi.remove(token, revokeTarget.user_id);
      setTeamMsg(`${t.teamRevoke}: ${revokeTarget.email}`);
      setRevokeTarget(null);
      await loadMembers();
      await reloadDashboard();
    } catch (err: unknown) {
      setTeamError(err instanceof Error ? err.message : "Failed to revoke member");
      setRevokeTarget(null);
    } finally {
      setBusyUserId(null);
    }
  }

  async function onChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setPasswordBusy(true);
    setPasswordError("");
    setPasswordMsg("");
    try {
      await authApi.changePassword(token, {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMsg(`${t.changePasswordTitle}: OK`);
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setPasswordBusy(false);
    }
  }

  const actorScopeName = dashboard.actor.branch_scope_id
    ? (branchNameById.get(dashboard.actor.branch_scope_id) ?? dashboard.actor.branch_scope_id)
    : t.teamScopeAllBranches;

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
        <Stack gap={2}>
          <Title order={1} size="h2">
            {t.teamTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.teamSubtitle}
          </Text>
        </Stack>
        {canManageTeam && (
          <Button
            component={Link}
            to={CRUD_ROUTES.ADMIN_TEAM_INVITE}
            data-testid="invite-member-link"
            size="xs"
            leftSection={<UserPlus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.teamInviteMember}
          </Button>
        )}
      </Group>

      {canManageTeam ? (
        <Stack gap="md">
          {teamMsg && (
            <Alert color="teal" variant="light" radius="md">
              {teamMsg}
            </Alert>
          )}
          {teamError && (
            <Alert color="red" variant="light" radius="md">
              {teamError}
            </Alert>
          )}

          <TeamMembersTable
            members={members}
            totalMembers={totalMembers}
            branchNameById={branchNameById}
            currentUserId={user?.id}
            busyUserId={busyUserId}
            onRequestRevoke={(member) => setRevokeTarget(member)}
          />

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={totalMembers}
            maxPage={PAGINATION_LIMITS.MAX_PAGE}
            pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
          />
        </Stack>
      ) : (
        <Alert
          color="yellow"
          variant="light"
          radius="md"
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
        >
          <Stack gap={4}>
            <Text size="xs" fw={600}>
              Read-only access ({translateEnum(dashboard.actor.role, t)}) —{" "}
              {PERMISSIONS.TEAM_MANAGE}
            </Text>
            <Text size="xs" ff="monospace" c="dimmed">
              {t.branchScopeBadge}: {actorScopeName}
            </Text>
          </Stack>
        </Alert>
      )}

      <TeamPasswordCard
        currentPassword={currentPassword}
        newPassword={newPassword}
        passwordBusy={passwordBusy}
        passwordMsg={passwordMsg}
        passwordError={passwordError}
        onCurrentPasswordChange={setCurrentPassword}
        onNewPasswordChange={setNewPassword}
        onChangePassword={onChangePassword}
      />

      <ConfirmDangerModal
        open={revokeTarget !== null}
        variant="danger"
        title={t.dangerRevokeTitle}
        description={
          revokeTarget
            ? `${revokeTarget.full_name} (${revokeTarget.email}) — ${t.dangerRevokeDesc}`
            : ""
        }
        confirmLabel={t.teamRevoke}
        loading={busyUserId !== null}
        onConfirm={confirmRevokeMember}
        onCancel={() => setRevokeTarget(null)}
      />
    </Stack>
  );
}
