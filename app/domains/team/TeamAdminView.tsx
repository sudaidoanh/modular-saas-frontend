import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import { ShieldAlert } from "lucide-react";
import { authApi, teamApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { ASSIGNABLE_ROLES, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TeamMember } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { TeamInvitePanel } from "./TeamInvitePanel";
import { TeamMembersTable, type MemberDraft } from "./TeamMembersTable";
import { TeamPasswordCard } from "./TeamPasswordCard";

export function TeamAdminView() {
  const { user, token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManageTeam = dashboard.actor.permissions.includes(PERMISSIONS.TEAM_MANAGE);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [drafts, setDrafts] = useState<Record<string, MemberDraft>>({});
  const [teamBusy, setTeamBusy] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [teamError, setTeamError] = useState("");
  const [teamMsg, setTeamMsg] = useState("");

  const [inviteFullName, setInviteFullName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [inviteRole, setInviteRole] = useState<string>(ASSIGNABLE_ROLES[1]);
  const [inviteBranchId, setInviteBranchId] = useState("");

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
    const list = await teamApi.list(token);
    const normalized: TeamMember[] = list.map((m) => ({
      ...m,
      is_active: m.is_active ?? true,
    }));
    setMembers(normalized);
    setDrafts(
      Object.fromEntries(
        normalized.map((m) => [
          m.user_id,
          {
            role: m.role,
            branch_id: m.branch_id ?? "",
          },
        ])
      )
    );
  }, [token, canManageTeam]);

  useEffect(() => {
    if (!canManageTeam) return;
    loadMembers().catch((e: unknown) =>
      setTeamError(e instanceof Error ? e.message : "Failed to load team members")
    );
  }, [canManageTeam, loadMembers]);

  async function onInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setTeamBusy(true);
    setTeamError("");
    setTeamMsg("");
    try {
      await teamApi.invite(token, {
        full_name: inviteFullName,
        email: inviteEmail,
        password: invitePassword,
        role: inviteRole,
        branch_id: inviteBranchId || null,
      });
      setInviteFullName("");
      setInviteEmail("");
      setInvitePassword("");
      setInviteRole(ASSIGNABLE_ROLES[1]);
      setInviteBranchId("");
      setTeamMsg(`${t.teamInviteMember}: ${inviteEmail}`);
      await loadMembers();
    } catch (err: unknown) {
      setTeamError(err instanceof Error ? err.message : "Failed to invite team member");
    } finally {
      setTeamBusy(false);
    }
  }

  async function onSaveMember(member: TeamMember) {
    if (!token) return;
    const draft = drafts[member.user_id];
    if (!draft) return;
    setBusyUserId(member.user_id);
    setTeamError("");
    setTeamMsg("");
    try {
      await teamApi.update(token, member.user_id, {
        role: draft.role,
        branch_id: draft.branch_id || null,
        clear_branch_scope: !draft.branch_id,
      });
      setTeamMsg(`${t.actionSave}: ${member.email}`);
      await loadMembers();
      await reloadDashboard();
    } catch (err: unknown) {
      setTeamError(err instanceof Error ? err.message : "Failed to update member");
    } finally {
      setBusyUserId(null);
    }
  }

  async function onRevokeMember(member: TeamMember) {
    if (!token || member.user_id === user?.id) return;
    setBusyUserId(member.user_id);
    setTeamError("");
    setTeamMsg("");
    try {
      await teamApi.remove(token, member.user_id);
      setTeamMsg(`${t.teamRevoke}: ${member.email}`);
      await loadMembers();
      await reloadDashboard();
    } catch (err: unknown) {
      setTeamError(err instanceof Error ? err.message : "Failed to revoke member");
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
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{t.teamTitle}</h1>
        <p className="text-xs text-stone-500">{t.teamSubtitle}</p>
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

          <div className="grid gap-6 lg:grid-cols-12">
            <TeamMembersTable
              members={members}
              branches={dashboard.branches}
              branchNameById={branchNameById}
              currentUserId={user?.id}
              drafts={drafts}
              busyUserId={busyUserId}
              onDraftChange={(userId, nextDraft) =>
                setDrafts((prev) => ({ ...prev, [userId]: nextDraft }))
              }
              onSaveMember={onSaveMember}
              onRevokeMember={onRevokeMember}
            />

            <TeamInvitePanel
              branches={dashboard.branches}
              inviteFullName={inviteFullName}
              inviteEmail={inviteEmail}
              invitePassword={invitePassword}
              inviteRole={inviteRole}
              inviteBranchId={inviteBranchId}
              teamBusy={teamBusy}
              onInviteFullNameChange={setInviteFullName}
              onInviteEmailChange={setInviteEmail}
              onInvitePasswordChange={setInvitePassword}
              onInviteRoleChange={setInviteRole}
              onInviteBranchIdChange={setInviteBranchId}
              onInvite={onInvite}
            />
          </div>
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
    </div>
  );
}
