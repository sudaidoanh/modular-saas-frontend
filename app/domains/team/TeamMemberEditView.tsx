import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { teamApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, ASSIGNABLE_ROLES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TeamMember } from "~/core/schemas";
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
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={APP_ROUTES.ADMIN_TEAM}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-stone-900">{t.editTeamMemberTitle}</h1>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.loadingRecord}
        </div>
      ) : !member ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.recordNotFound}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
        >
          <div className="rounded-lg border border-stone-100 bg-stone-50 p-3.5">
            <p className="text-sm font-semibold text-stone-900">{member.full_name}</p>
            <p className="font-mono text-xs text-stone-500">{member.email}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="member-edit-role"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Role
              </label>
              <select
                id="member-edit-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {ASSIGNABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="member-edit-branch"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.branchScopeBadge}
              </label>
              <select
                id="member-edit-branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">{t.teamScopeAllBranches}</option>
                {dashboard.branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4">
            <Link
              to={APP_ROUTES.ADMIN_TEAM}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.actionCancel}
            </Link>
            <button
              type="submit"
              disabled={saving}
              data-testid="submit-team-member-edit"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? t.saving : t.actionSave}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
