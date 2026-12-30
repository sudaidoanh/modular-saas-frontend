import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { ShieldAlert, UserPlus } from "lucide-react";
import { authApi, teamApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { CRUD_ROUTES, PAGINATION, PAGINATION_LIMITS, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TeamMember } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { PaginationBar } from "~/core/ui/PaginationBar";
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.teamTitle}</h1>
          <p className="text-xs text-stone-500">{t.teamSubtitle}</p>
        </div>
        {canManageTeam && (
          <Link
            to={CRUD_ROUTES.ADMIN_TEAM_INVITE}
            data-testid="invite-member-link"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <UserPlus className="h-3.5 w-3.5" /> {t.teamInviteMember}
          </Link>
        )}
      </div>

      {canManageTeam ? (
        <div className="space-y-4">
          {teamMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              {teamMsg}
            </div>
          )}
          {teamError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {teamError}
            </div>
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
        </div>
      ) : (
        <section className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div className="space-y-1">
            <p className="font-semibold">
              Read-only access ({dashboard.actor.role}) — {PERMISSIONS.TEAM_MANAGE} permission
              required to manage team members.
            </p>
            <p className="font-mono text-[11px] text-amber-800">
              {t.branchScopeBadge}: {actorScopeName}
            </p>
          </div>
        </section>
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
    </div>
  );
}
