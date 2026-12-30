import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import { KeyRound, ShieldAlert, UserPlus, Users } from "lucide-react";
import { authApi, teamApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { ASSIGNABLE_ROLES, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TeamMember } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface MemberDraft {
  role: string;
  branch_id: string;
}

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
            <section className="rounded-xl border border-stone-200 bg-white p-5 lg:col-span-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <Users className="h-4 w-4 text-stone-500" />
                  {t.teamTitle} ({members.length})
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 text-stone-500">
                    <tr>
                      <th className="py-2 pr-3">Member</th>
                      <th className="py-2 pr-3">Role</th>
                      <th className="py-2 pr-3">{t.branchScopeBadge}</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {members.map((member) => {
                      const draft = drafts[member.user_id] ?? {
                        role: member.role,
                        branch_id: member.branch_id ?? "",
                      };
                      const scopeLabel =
                        member.branch_name ||
                        (member.branch_id ? branchNameById.get(member.branch_id) : null) ||
                        t.teamScopeAllBranches;
                      const isSelf = member.user_id === user?.id;
                      const isRowBusy = busyUserId === member.user_id;

                      return (
                        <tr key={member.user_id} className="align-top">
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-stone-900">{member.full_name}</p>
                            <p className="font-mono text-[11px] text-stone-500">{member.email}</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              <span
                                data-testid={`member-role-badge-${member.user_id}`}
                                className="rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] uppercase text-teal-800"
                              >
                                {member.role}
                              </span>
                              <span
                                data-testid={`member-scope-badge-${member.user_id}`}
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                                  member.branch_id
                                    ? "bg-amber-50 text-amber-900"
                                    : "bg-stone-100 text-stone-700"
                                }`}
                              >
                                {scopeLabel}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <select
                              aria-label={`Role for ${member.full_name}`}
                              value={draft.role}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [member.user_id]: { ...draft, role: e.target.value },
                                }))
                              }
                              className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
                            >
                              {ASSIGNABLE_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 pr-3">
                            <select
                              aria-label={`Branch scope for ${member.full_name}`}
                              value={draft.branch_id}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [member.user_id]: { ...draft, branch_id: e.target.value },
                                }))
                              }
                              className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
                            >
                              <option value="">{t.teamScopeAllBranches}</option>
                              {dashboard.branches.map((branch) => (
                                <option key={branch.id} value={branch.id}>
                                  {branch.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                data-testid={`save-member-${member.user_id}`}
                                disabled={isRowBusy}
                                onClick={() => onSaveMember(member)}
                                className="rounded-lg bg-stone-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                              >
                                {t.actionSave}
                              </button>
                              <button
                                type="button"
                                data-testid={`revoke-member-${member.user_id}`}
                                disabled={isSelf || isRowBusy}
                                onClick={() => onRevokeMember(member)}
                                className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                {t.teamRevoke}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <form
              onSubmit={onInvite}
              className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-4"
            >
              <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                <UserPlus className="h-4 w-4 text-stone-500" />
                {t.teamInviteMember}
              </h2>
              <div>
                <label htmlFor="invite-full-name" className="mb-1 block text-xs text-stone-600">
                  Full Name
                </label>
                <input
                  id="invite-full-name"
                  value={inviteFullName}
                  onChange={(e) => setInviteFullName(e.target.value)}
                  placeholder="Linh Pham"
                  required
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="invite-email" className="mb-1 block text-xs text-stone-600">
                  Email
                </label>
                <input
                  id="invite-email"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="staff@company.dev"
                  required
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="invite-password" className="mb-1 block text-xs text-stone-600">
                  Password
                </label>
                <input
                  id="invite-password"
                  type="password"
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={8}
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="invite-role" className="mb-1 block text-xs text-stone-600">
                  Role
                </label>
                <select
                  id="invite-role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="invite-branch" className="mb-1 block text-xs text-stone-600">
                  {t.branchScopeBadge}
                </label>
                <select
                  id="invite-branch"
                  value={inviteBranchId}
                  onChange={(e) => setInviteBranchId(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">{t.teamScopeAllBranches}</option>
                  {dashboard.branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={teamBusy}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {t.teamInviteMember}
              </button>
            </form>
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

      <section className="max-w-lg rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
          <KeyRound className="h-4 w-4 text-stone-500" />
          {t.changePasswordTitle}
        </h2>

        {passwordMsg && (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            {passwordMsg}
          </div>
        )}
        {passwordError && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {passwordError}
          </div>
        )}

        <form onSubmit={onChangePassword} className="mt-4 space-y-3">
          <div>
            <label htmlFor="current-password" className="mb-1 block text-xs text-stone-600">
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label htmlFor="new-password" className="mb-1 block text-xs text-stone-600">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={passwordBusy}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            {t.changePasswordBtn}
          </button>
        </form>
      </section>
    </div>
  );
}
