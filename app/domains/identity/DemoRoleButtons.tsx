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
            className="flex flex-col items-start rounded-lg border border-stone-200 bg-white px-3 py-2 text-left transition hover:border-stone-400 hover:bg-stone-50"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-xs font-semibold text-stone-900">{t[acc.roleKey]}</span>
              <span className="font-mono text-[11px] text-stone-500">{acc.email}</span>
            </div>
            <span className="mt-0.5 text-[11px] text-stone-500">{t[acc.scopeKey]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
