import { useId, useState } from "react";
import { Languages } from "lucide-react";
import { useLocale } from "../i18n/LocaleContext";
import type { Locale } from "../i18n/types";

export interface LocalizedFieldConfig {
  key: string;
  label: string;
  multiline?: boolean;
  placeholder?: string;
}

export interface LocalizedFieldsInputProps {
  fields: LocalizedFieldConfig[];
  value: Record<string, Record<string, string>>;
  onChange: (next: Record<string, Record<string, string>>) => void;
  title?: string;
}

const SUPPORTED_LOCALES: readonly Locale[] = ["en", "vi"];

export function LocalizedFieldsInput({
  fields,
  value,
  onChange,
  title,
}: LocalizedFieldsInputProps) {
  const { t } = useLocale();
  const [activeLocale, setActiveLocale] = useState<Locale>("en");
  const baseId = useId();

  function hasLocaleContent(lang: Locale): boolean {
    const map = value[lang];
    if (!map) return false;
    return Object.values(map).some((entry) => typeof entry === "string" && entry.trim().length > 0);
  }

  function handleFieldChange(fieldKey: string, nextValue: string) {
    const currentBucket = value[activeLocale] ?? {};
    onChange({
      ...value,
      [activeLocale]: {
        ...currentBucket,
        [fieldKey]: nextValue,
      },
    });
  }

  const activeValues = value[activeLocale] ?? {};

  return (
    <section
      data-testid="localized-fields-input"
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs"
    >
      <div className="flex flex-col gap-3 border-b border-stone-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-700">
            <Languages className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              {title || t.localizedFieldsTitle}
            </h3>
            <p className="text-xs text-stone-500">{t.localizedFieldsHint}</p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label={title || t.localizedFieldsTitle}
          className="inline-flex self-start rounded-lg border border-stone-200 bg-stone-100 p-0.5 sm:self-auto"
        >
          {SUPPORTED_LOCALES.map((lang) => {
            const selected = activeLocale === lang;
            const populated = hasLocaleContent(lang);
            const tabLabel = lang === "en" ? t.localizedTabEn : t.localizedTabVi;

            return (
              <button
                key={lang}
                type="button"
                role="tab"
                id={`${baseId}-tab-${lang}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                data-testid={`localized-tab-${lang}`}
                onClick={() => setActiveLocale(lang)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
                  selected
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <span>{tabLabel}</span>
                {populated && (
                  <span
                    data-testid={`localized-dot-${lang}`}
                    title={t.localizedHasContent}
                    className="h-1.5 w-1.5 rounded-full bg-teal-600"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${activeLocale}`}
        className="mt-4 space-y-3"
      >
        {fields.map((field) => {
          const inputId = `${baseId}-${activeLocale}-${field.key}`;
          const fieldVal = activeValues[field.key] ?? "";

          return (
            <div key={field.key} className="space-y-1">
              <label
                htmlFor={inputId}
                className="flex items-center justify-between text-xs font-medium text-stone-700"
              >
                <span>{field.label}</span>
                <span className="font-mono text-[10px] uppercase text-stone-400">
                  {activeLocale}
                </span>
              </label>

              {field.multiline ? (
                <textarea
                  id={inputId}
                  rows={3}
                  value={fieldVal}
                  placeholder={field.placeholder}
                  onChange={(event) => handleFieldChange(field.key, event.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                />
              ) : (
                <input
                  id={inputId}
                  type="text"
                  value={fieldVal}
                  placeholder={field.placeholder}
                  onChange={(event) => handleFieldChange(field.key, event.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
