import { Link } from "react-router";
import { Pencil, Trash2, Users } from "lucide-react";
import { adminTeamMemberEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TeamMember } from "~/core/schemas";

interface TeamMembersTableProps {
  members: TeamMember[];
  totalMembers?: number;
  branchNameById: Map<string, string>;
  currentUserId: string | undefined;
  busyUserId: string | null;
  onRequestRevoke: (member: TeamMember) => void;
}

export function TeamMembersTable({
  members,
  totalMembers,
  branchNameById,
  currentUserId,
  busyUserId,
  onRequestRevoke,
}: TeamMembersTableProps) {
  const { t } = useLocale();

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
          <Users className="h-4 w-4 text-stone-500" />
          {t.teamTitle} ({totalMembers ?? members.length})
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 text-stone-500">
            <tr>
              <th className="whitespace-nowrap py-2.5 pr-4 font-medium">Member</th>
              <th className="whitespace-nowrap py-2.5 pr-4 font-medium">Role</th>
              <th className="whitespace-nowrap py-2.5 pr-4 font-medium">{t.branchScopeBadge}</th>
              <th className="whitespace-nowrap py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {members.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-stone-500">
                  —
                </td>
              </tr>
            ) : (
              members.map((member) => {
                const scopeLabel =
                  member.branch_name ||
                  (member.branch_id ? branchNameById.get(member.branch_id) : null) ||
                  t.teamScopeAllBranches;
                const isSelf = member.user_id === currentUserId;
                const isRowBusy = busyUserId === member.user_id;

                return (
                  <tr key={member.user_id} data-testid={`member-row-${member.user_id}`}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-stone-900">{member.full_name}</p>
                      <p className="font-mono text-[11px] text-stone-500">{member.email}</p>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4">
                      <span
                        data-testid={`member-role-badge-${member.user_id}`}
                        className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] uppercase text-teal-800"
                      >
                        {member.role}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4">
                      <span
                        data-testid={`member-scope-badge-${member.user_id}`}
                        className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-700"
                      >
                        {scopeLabel}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          to={adminTeamMemberEditPath(member.user_id)}
                          data-testid={`edit-member-${member.user_id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          <Pencil className="h-3 w-3" /> {t.editRecord}
                        </Link>
                        <button
                          type="button"
                          data-testid={`revoke-member-${member.user_id}`}
                          disabled={isSelf || isRowBusy}
                          onClick={() => onRequestRevoke(member)}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" /> {t.teamRevoke}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
