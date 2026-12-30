import { Languages } from "lucide-react";
import { useLocale } from "../i18n/LocaleContext";
import type { TranslationsMap } from "../schemas";

export interface TranslationPreviewField {
  key: string;
  label: string;
}

export interface TranslationsPreviewCardProps {
  translations?: TranslationsMap;
  fields: TranslationPreviewField[];
}

const LOCALES = ["en", "vi"] as const;

export function TranslationsPreviewCard({ translations, fields }: TranslationsPreviewCardProps) {
  const { t } = useLocale();
  const safeMap = translations ?? {};

  return (
    <section
      data-testid="translations-preview-card"
      className="space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4"
    >
      <div className="flex items-center gap-2">
        <Languages className="h-4 w-4 text-teal-700" aria-hidden="true" />
        <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-700">
          {t.localizedFieldsTitle} (EN / VI)
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {LOCALES.map((lang) => {
          const bucket = safeMap[lang] ?? {};
          const entries = fields
            .map((f) => ({ label: f.label, value: bucket[f.key]?.trim() || "" }))
            .filter((entry) => entry.value.length > 0);
          return (
            <div
              key={lang}
              data-testid={`translations-preview-${lang}`}
              className="space-y-2 rounded-lg border border-stone-200 bg-white p-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase text-stone-700">
                  {lang === "en" ? t.localizedTabEn : t.localizedTabVi}
                </span>
                {entries.length > 0 && (
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-600" aria-hidden="true" />
                )}
              </div>
              {entries.length === 0 ? (
                <p className="text-xs italic text-stone-400">—</p>
              ) : (
                <dl className="space-y-1.5 text-xs">
                  {entries.map((entry) => (
                    <div key={entry.label}>
                      <dt className="text-[10px] font-medium uppercase tracking-wide text-stone-500">
                        {entry.label}
                      </dt>
                      <dd className="mt-0.5 whitespace-pre-wrap text-stone-800">{entry.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
