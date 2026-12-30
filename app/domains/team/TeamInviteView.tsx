import React, { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import { ArrowLeft, UserPlus } from "lucide-react";
import { generateIdempotencyKey, teamApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, ASSIGNABLE_ROLES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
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
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={APP_ROUTES.ADMIN_TEAM}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-stone-900">{t.inviteTeamMemberTitle}</h1>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
      >
        <div>
          <label
            htmlFor="invite-full-name"
            className="mb-1 block text-xs font-medium text-stone-700"
          >
            Full Name
          </label>
          <input
            id="invite-full-name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              resetInviteKey();
            }}
            placeholder="Linh Pham"
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label htmlFor="invite-email" className="mb-1 block text-xs font-medium text-stone-700">
            Email
          </label>
          <input
            id="invite-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              resetInviteKey();
            }}
            placeholder="staff@company.dev"
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label
            htmlFor="invite-password"
            className="mb-1 block text-xs font-medium text-stone-700"
          >
            Password
          </label>
          <input
            id="invite-password"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              resetInviteKey();
            }}
            placeholder="••••••••"
            required
            minLength={8}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="invite-role" className="mb-1 block text-xs font-medium text-stone-700">
              Role
            </label>
            <select
              id="invite-role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                resetInviteKey();
              }}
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
              htmlFor="invite-branch"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              {t.branchScopeBadge}
            </label>
            <select
              id="invite-branch"
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                resetInviteKey();
              }}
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
            data-testid="submit-team-invite"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            <UserPlus className="h-3.5 w-3.5" />
            {saving ? t.saving : t.teamInviteMember}
          </button>
        </div>
      </form>
    </div>
  );
}
