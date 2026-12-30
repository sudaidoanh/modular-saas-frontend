import { useLocale } from "../i18n/LocaleContext";
import { resolveAssetUrl } from "../tenant/tenantHost";

export interface ImagePresetOption {
  label: string;
  url: string;
}

export interface ImageUrlFieldProps {
  inputId: string;
  label: string;
  value: string;
  fallbackUrl: string;
  placeholder: string;
  alt: string;
  previewTestId: string;
  errorTestId: string;
  error?: string;
  presets: readonly ImagePresetOption[];
  variant?: "square" | "video";
  onChange: (nextUrl: string) => void;
}

export function ImageUrlField({
  inputId,
  label,
  value,
  fallbackUrl,
  placeholder,
  alt,
  previewTestId,
  errorTestId,
  error,
  presets,
  variant = "square",
  onChange,
}: ImageUrlFieldProps) {
  const { t } = useLocale();
  const previewSrc = resolveAssetUrl(value) ?? fallbackUrl;

  const inputAndPresets = (
    <div className="min-w-0 flex-1 space-y-2">
      <input
        id={inputId}
        type="text"
        value={value}
        aria-invalid={Boolean(error)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
      />
      {error && (
        <p role="alert" data-testid={errorTestId} className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      <div className="space-y-1">
        <p className="text-[11px] font-medium text-stone-500">{t.imagePresetLabel}</p>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() => onChange(preset.url)}
              className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                value === preset.url
                  ? "border-teal-600 bg-teal-50 text-teal-800"
                  : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-2 sm:col-span-2">
      <label htmlFor={inputId} className="block text-xs font-medium text-stone-700">
        {label}
      </label>
      {variant === "video" ? (
        <>
          <div className="aspect-video max-w-md overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
            <img
              src={previewSrc}
              alt={alt}
              data-testid={previewTestId}
              className="h-full w-full object-cover"
            />
          </div>
          {inputAndPresets}
        </>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <img
            src={previewSrc}
            alt={alt}
            data-testid={previewTestId}
            className="h-20 w-20 shrink-0 rounded-lg border border-stone-200 bg-stone-50 object-cover"
          />
          {inputAndPresets}
        </div>
      )}
    </div>
  );
}
