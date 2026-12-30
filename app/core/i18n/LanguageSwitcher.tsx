import { Globe } from "lucide-react";
import { useLocale } from "./LocaleContext";

export function LanguageSwitcher() {
  const { locale, toggleLocale } = useLocale();
  return (
    <button
      type="button"
      onClick={toggleLocale}
      aria-label="Switch language"
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-stone-300 bg-white px-2.5 py-1 font-mono text-xs font-medium text-stone-700 transition hover:bg-stone-100"
    >
      <Globe className="h-3.5 w-3.5 text-teal-700" />
      <span>{locale === "en" ? "EN / VI" : "VI / EN"}</span>
    </button>
  );
}
