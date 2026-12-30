import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Lock } from "lucide-react";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, DEMO_ACCOUNTS, DEMO_PASSWORD } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import { detectBrowserHostMode, hubUrl, type HostMode } from "~/core/tenant/tenantHost";
import { DemoRoleButtons } from "./DemoRoleButtons";

function formatHostLabel(mode: HostMode | null): string {
  if (!mode) return "";
  if (mode.kind === "company") return `${mode.slug}.localhost`;
  if (mode.kind === "platform") return "platform.localhost";
  return "localhost";
}

function defaultEmailForHost(mode: HostMode): string {
  if (mode.kind === "platform") return DEMO_ACCOUNTS[0].email;
  if (mode.kind === "company") {
    const slugHint = mode.slug.split("-")[0]?.toLowerCase() ?? "";
    const matched = DEMO_ACCOUNTS.find(
      (a) => a.email !== DEMO_ACCOUNTS[0].email && a.email.toLowerCase().includes(slugHint)
    );
    return matched ? matched.email : DEMO_ACCOUNTS[1].email;
  }
  return DEMO_ACCOUNTS[0].email;
}

export function LoginView({ redirectTo = APP_ROUTES.ADMIN }: { redirectTo?: string }) {
  const { login } = useAuth();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [hostMode, setHostMode] = useState<HostMode | null>(null);
  const [backHref, setBackHref] = useState<string>(APP_ROUTES.HOME);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>(DEMO_PASSWORD);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const detected = detectBrowserHostMode();
    setHostMode(detected);
    setEmail(defaultEmailForHost(detected));
    setBackHref(hubUrl());
  }, []);

  async function submit(targetEmail: string, targetPass: string) {
    setError("");
    setSubmitting(true);
    try {
      await login(targetEmail, targetPass);
      navigate(redirectTo);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    submit(email, password);
  }

  const hostLabel = formatHostLabel(hostMode);

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-7 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-stone-900">{t.signIn}</h1>
              <p className="min-h-4 truncate font-mono text-xs text-stone-500">{hostLabel}</p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-5 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50"
          >
            {t.signIn}
          </button>
        </form>

        {hostMode !== null && (
          <div className="mt-6 border-t border-stone-100 pt-5">
            <DemoRoleButtons
              hostMode={hostMode}
              onSelect={(selectedEmail) => {
                setEmail(selectedEmail);
                setPassword(DEMO_PASSWORD);
                submit(selectedEmail, DEMO_PASSWORD);
              }}
            />
          </div>
        )}

        <div className="mt-5 text-center">
          <a href={backHref} className="text-xs text-stone-500 underline hover:text-stone-900">
            {t.backToHub}
          </a>
        </div>
      </div>
    </div>
  );
}
