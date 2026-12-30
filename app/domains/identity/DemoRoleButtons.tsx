import { ShieldCheck } from "lucide-react";
import { DEMO_ACCOUNTS, PLATFORM_EXTRA_DEMO_ACCOUNTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { HostMode } from "~/core/tenant/tenantHost";

const PLATFORM_EMAIL = "platform@nexus.dev";

function selectAccountsForHost(hostMode?: HostMode | null) {
  const platformAccounts = [
    ...DEMO_ACCOUNTS.filter((acc) => acc.email === PLATFORM_EMAIL),
    ...PLATFORM_EXTRA_DEMO_ACCOUNTS,
  ];
  if (hostMode?.kind === "platform") {
    return platformAccounts;
  }
  if (hostMode?.kind === "company") {
    const tenantOnly = DEMO_ACCOUNTS.filter((acc) => acc.email !== PLATFORM_EMAIL);
    const slugHint = hostMode.slug.split("-")[0]?.toLowerCase() ?? "";
    if (!slugHint) return tenantOnly;
    return [...tenantOnly].sort((a, b) => {
      const aMatches = a.email.toLowerCase().includes(slugHint) ? 0 : 1;
      const bMatches = b.email.toLowerCase().includes(slugHint) ? 0 : 1;
      return aMatches - bMatches;
    });
  }
  return [...platformAccounts, ...DEMO_ACCOUNTS.filter((acc) => acc.email !== PLATFORM_EMAIL)];
}

export function DemoRoleButtons({
  onSelect,
  hostMode,
}: {
  onSelect: (email: string) => void;
  hostMode?: HostMode | null;
}) {
  const { t } = useLocale();
  const accounts = selectAccountsForHost(hostMode);
  const heading =
    hostMode?.kind === "platform"
      ? t.demoAccountsPlatformOnly
      : hostMode?.kind === "company"
        ? t.demoAccountsTenantOnly
        : t.demoAccountsHeading;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-stone-500">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>{heading}</span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {accounts.map((acc) => (
          <button
            key={acc.email}
            type="button"
            onClick={() => onSelect(acc.email)}
            className="flex flex-col items-start rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-left transition hover:border-stone-400 hover:bg-stone-50"
          >
            <span className="text-xs font-semibold text-stone-900">{t[acc.roleKey]}</span>
            <span className="mt-0.5 font-mono text-[11px] text-teal-800">{acc.email}</span>
            <span className="mt-1 text-[11px] leading-snug text-stone-500">{t[acc.scopeKey]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
