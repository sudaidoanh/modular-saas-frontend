import { ShieldCheck } from "lucide-react";
import { DEMO_ACCOUNTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";

export function DemoRoleButtons({ onSelect }: { onSelect: (email: string) => void }) {
  const { t } = useLocale();
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-stone-500">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>{t.demoAccountsHeading}</span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {DEMO_ACCOUNTS.map((acc) => (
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
