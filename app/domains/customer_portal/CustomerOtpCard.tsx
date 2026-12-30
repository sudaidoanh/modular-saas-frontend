import React from "react";
import { CheckCircle2, ExternalLink, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { SEO_DEFAULTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";

interface CustomerOtpCardProps {
  email: string;
  otpCode: string;
  otpSent: boolean;
  sandboxHint: string | null;
  requestingOtp: boolean;
  verifyingOtp: boolean;
  onEmailChange: (value: string) => void;
  onOtpCodeChange: (value: string) => void;
  onRequestOtp: (e: React.FormEvent) => void;
  onVerifyOtp: (e: React.FormEvent) => void;
}

export function CustomerOtpCard({
  email,
  otpCode,
  otpSent,
  sandboxHint,
  requestingOtp,
  verifyingOtp,
  onEmailChange,
  onOtpCodeChange,
  onRequestOtp,
  onVerifyOtp,
}: CustomerOtpCardProps) {
  const { t } = useLocale();

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-7">
        <div className="mb-5 space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-teal-800">
            <Mail className="h-3 w-3" /> Step 1 · OTP
          </span>
          <h2 className="text-lg font-bold text-stone-900">{t.myPortalTitle}</h2>
          <p className="text-xs leading-relaxed text-stone-600">{t.myPortalSubtitle}</p>
        </div>

        <form onSubmit={onRequestOtp} className="space-y-4">
          <div>
            <label
              htmlFor="customer-portal-email"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Email
            </label>
            <input
              id="customer-portal-email"
              type="email"
              required
              autoComplete="email"
              placeholder="buyer@example.com"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={requestingOtp}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
          >
            <Mail className="h-4 w-4" />
            {t.myPortalRequestOtpBtn}
          </button>
        </form>

        {otpSent && (
          <div
            data-testid="otp-requested-notice"
            className="mt-5 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900"
          >
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Verification code sent to <span className="font-mono">{email.trim()}</span>
                </p>
                <a
                  href={SEO_DEFAULTS.DEFAULT_MAILPIT_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-teal-800 underline hover:text-teal-900"
                >
                  {t.mailpitInbox}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {sandboxHint && (
              <div
                data-testid="otp-sandbox-hint"
                className="rounded-lg border border-emerald-300 bg-white px-3 py-2 font-mono text-xs text-stone-800"
              >
                Sandbox OTP: <strong className="text-teal-800">{sandboxHint}</strong>
              </div>
            )}
          </div>
        )}
      </section>

      {otpSent && (
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-7">
          <div className="mb-4 space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-stone-700">
              <KeyRound className="h-3 w-3" /> Step 2 · 6-Digit Code
            </span>
            <h3 className="text-base font-bold text-stone-900">{t.myPortalVerifyBtn}</h3>
          </div>

          <form onSubmit={onVerifyOtp} className="space-y-4">
            <div>
              <label
                htmlFor="customer-portal-otp"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                6-Digit Verification Code
              </label>
              <input
                id="customer-portal-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder="123456"
                value={otpCode}
                onChange={(e) => onOtpCodeChange(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-base tracking-[0.3em] text-stone-900 placeholder:tracking-normal placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={verifyingOtp}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              {t.myPortalVerifyBtn}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
