import { Users } from "lucide-react";
import { ASSIGNABLE_ROLES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch, TeamMember } from "~/core/schemas";

export interface MemberDraft {
  role: string;
  branch_id: string;
}

interface TeamMembersTableProps {
  members: TeamMember[];
  branches: Branch[];
  branchNameById: Map<string, string>;
  currentUserId: string | undefined;
  drafts: Record<string, MemberDraft>;
  busyUserId: string | null;
  onDraftChange: (userId: string, nextDraft: MemberDraft) => void;
  onSaveMember: (member: TeamMember) => void;
  onRevokeMember: (member: TeamMember) => void;
}

export function TeamMembersTable({
  members,
  branches,
  branchNameById,
  currentUserId,
  drafts,
  busyUserId,
  onDraftChange,
  onSaveMember,
  onRevokeMember,
}: TeamMembersTableProps) {
  const { t } = useLocale();

  return (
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
              const isSelf = member.user_id === currentUserId;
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
                        onDraftChange(member.user_id, { ...draft, role: e.target.value })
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
                        onDraftChange(member.user_id, { ...draft, branch_id: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value="">{t.teamScopeAllBranches}</option>
                      {branches.map((branch) => (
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
  );
}
