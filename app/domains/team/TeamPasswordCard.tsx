import React from "react";
import { KeyRound } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";

interface TeamPasswordCardProps {
  currentPassword: string;
  newPassword: string;
  passwordBusy: boolean;
  passwordMsg: string;
  passwordError: string;
  onCurrentPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onChangePassword: (e: React.FormEvent) => void;
}

export function TeamPasswordCard({
  currentPassword,
  newPassword,
  passwordBusy,
  passwordMsg,
  passwordError,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onChangePassword,
}: TeamPasswordCardProps) {
  const { t } = useLocale();

  return (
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
            onChange={(e) => onCurrentPasswordChange(e.target.value)}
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
            onChange={(e) => onNewPasswordChange(e.target.value)}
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
  );
}
