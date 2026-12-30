import React from "react";
import { UserPlus } from "lucide-react";
import { ASSIGNABLE_ROLES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch } from "~/core/schemas";

interface TeamInvitePanelProps {
  branches: Branch[];
  inviteFullName: string;
  inviteEmail: string;
  invitePassword: string;
  inviteRole: string;
  inviteBranchId: string;
  teamBusy: boolean;
  onInviteFullNameChange: (value: string) => void;
  onInviteEmailChange: (value: string) => void;
  onInvitePasswordChange: (value: string) => void;
  onInviteRoleChange: (value: string) => void;
  onInviteBranchIdChange: (value: string) => void;
  onInvite: (e: React.FormEvent) => void;
}

export function TeamInvitePanel({
  branches,
  inviteFullName,
  inviteEmail,
  invitePassword,
  inviteRole,
  inviteBranchId,
  teamBusy,
  onInviteFullNameChange,
  onInviteEmailChange,
  onInvitePasswordChange,
  onInviteRoleChange,
  onInviteBranchIdChange,
  onInvite,
}: TeamInvitePanelProps) {
  const { t } = useLocale();

  return (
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
          onChange={(e) => onInviteFullNameChange(e.target.value)}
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
          onChange={(e) => onInviteEmailChange(e.target.value)}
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
          onChange={(e) => onInvitePasswordChange(e.target.value)}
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
          onChange={(e) => onInviteRoleChange(e.target.value)}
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
          onChange={(e) => onInviteBranchIdChange(e.target.value)}
          className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
        >
          <option value="">{t.teamScopeAllBranches}</option>
          {branches.map((branch) => (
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
  );
}
