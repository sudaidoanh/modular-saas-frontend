import { useRef } from "react";
import { ImageIcon, Search, Sliders, Upload, X } from "lucide-react";
import { LOGO_IMAGE_PRESETS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationsMap } from "~/core/schemas";
import { isSafeAssetUrl, resolveAssetUrl } from "~/core/tenant/tenantHost";
import { LocalizedFieldsInput } from "~/core/ui/LocalizedFieldsInput";

export interface LayoutBrandingPanelProps {
  brandName: string;
  tagline: string;
  accentColor: string;
  logoUrl: string;
  uploadingLogo: boolean;
  canEdit: boolean;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  homeFeaturedLimit: number;
  homeBlogLimit: number;
  homeLookupLimit: number;
  translations: TranslationsMap;
  onBrandNameChange: (v: string) => void;
  onTaglineChange: (v: string) => void;
  onAccentColorChange: (v: string) => void;
  onLogoUrlChange: (v: string) => void;
  onUploadLogo: (file: File) => void;
  onSeoTitleChange: (v: string) => void;
  onSeoDescriptionChange: (v: string) => void;
  onSeoKeywordsChange: (v: string) => void;
  onHomeFeaturedLimitChange: (v: number) => void;
  onHomeBlogLimitChange: (v: number) => void;
  onHomeLookupLimitChange: (v: number) => void;
  onTranslationsChange: (v: TranslationsMap) => void;
}

function clampLimit(raw: string, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(24, Math.max(1, Math.trunc(num)));
}

export function LayoutBrandingPanel({
  brandName,
  tagline,
  accentColor,
  logoUrl,
  uploadingLogo,
  canEdit,
  seoTitle,
  seoDescription,
  seoKeywords,
  homeFeaturedLimit,
  homeBlogLimit,
  homeLookupLimit,
  translations,
  onBrandNameChange,
  onTaglineChange,
  onAccentColorChange,
  onLogoUrlChange,
  onUploadLogo,
  onSeoTitleChange,
  onSeoDescriptionChange,
  onSeoKeywordsChange,
  onHomeFeaturedLimitChange,
  onHomeBlogLimitChange,
  onHomeLookupLimitChange,
  onTranslationsChange,
}: LayoutBrandingPanelProps) {
  const { t } = useLocale();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const trimmedLogo = logoUrl.trim();
  const logoInvalid = trimmedLogo.length > 0 && !isSafeAssetUrl(trimmedLogo);
  const resolvedLogo = resolveAssetUrl(trimmedLogo);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-900">{t.companyNameLabel}</h2>
        <input
          aria-label={t.companyNameLabel}
          value={brandName}
          onChange={(e) => onBrandNameChange(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
        />
        <input
          aria-label="Tagline"
          value={tagline}
          onChange={(e) => onTaglineChange(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
        />
        <div className="flex items-center gap-3">
          <input
            type="color"
            aria-label="Accent color"
            value={accentColor}
            onChange={(e) => onAccentColorChange(e.target.value)}
            className="h-8 w-12 cursor-pointer rounded border"
          />
          <span className="font-mono text-xs text-stone-600">{accentColor}</span>
        </div>

        <div className="space-y-2.5 border-t border-stone-100 pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-800">{t.companyLogoLabel}</span>
            {trimmedLogo && canEdit && (
              <button
                type="button"
                onClick={() => onLogoUrlChange("")}
                className="inline-flex items-center gap-1 rounded border border-stone-200 px-2 py-0.5 text-[11px] text-stone-600 hover:bg-stone-50"
              >
                <X className="h-3 w-3" /> {t.cancelAction}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50">
              {resolvedLogo ? (
                <img
                  src={resolvedLogo}
                  alt={brandName || t.companyLogoLabel}
                  data-testid="builder-logo-preview"
                  className="h-10 w-10 rounded-lg object-contain"
                />
              ) : (
                <ImageIcon className="h-5 w-5 text-stone-400" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <input
                type="text"
                aria-label={t.companyLogoLabel}
                placeholder="/images/logo-kuro.svg"
                value={logoUrl}
                onChange={(e) => onLogoUrlChange(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 font-mono text-xs"
              />
              {logoInvalid && <p className="text-[11px] text-red-600">{t.invalidImageUrlError}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              data-testid="builder-logo-file-input"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              disabled={!canEdit || uploadingLogo}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadLogo(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={!canEdit || uploadingLogo}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploadingLogo ? t.companyLogoUploading : t.companyLogoUploadBtn}
            </button>
            <span className="text-[11px] text-stone-500">{t.companyLogoPresetsLabel}:</span>
            {LOGO_IMAGE_PRESETS.map((preset) => (
              <button
                key={preset.url}
                type="button"
                disabled={!canEdit}
                onClick={() => onLogoUrlChange(preset.url)}
                className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-stone-500">{t.companyLogoHint}</p>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-teal-700" />
          <h2 className="text-sm font-semibold text-stone-900">{t.seoSectionTitle}</h2>
        </div>
        <div>
          <label className="mb-1 block text-xs text-stone-600">{t.seoTitleLabel}</label>
          <input
            aria-label={t.seoTitleLabel}
            value={seoTitle}
            onChange={(e) => onSeoTitleChange(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-stone-600">{t.seoDescLabel}</label>
          <textarea
            aria-label={t.seoDescLabel}
            rows={2}
            value={seoDescription}
            onChange={(e) => onSeoDescriptionChange(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-stone-600">{t.seoKeywordsLabel}</label>
          <input
            aria-label={t.seoKeywordsLabel}
            value={seoKeywords}
            onChange={(e) => onSeoKeywordsChange(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
          />
        </div>

        <div className="space-y-2.5 border-t border-stone-100 pt-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-teal-700" />
            <h3 className="text-xs font-semibold text-stone-900">{t.homepageLimitsTitle}</h3>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] text-stone-600">
                {t.homeFeaturedLimitLabel}
              </label>
              <input
                type="number"
                min={1}
                max={24}
                aria-label={t.homeFeaturedLimitLabel}
                value={homeFeaturedLimit}
                onChange={(e) => onHomeFeaturedLimitChange(clampLimit(e.target.value, 4))}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-stone-600">
                {t.homeBlogLimitLabel}
              </label>
              <input
                type="number"
                min={1}
                max={24}
                aria-label={t.homeBlogLimitLabel}
                value={homeBlogLimit}
                onChange={(e) => onHomeBlogLimitChange(clampLimit(e.target.value, 3))}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-stone-600">
                {t.homeLookupLimitLabel}
              </label>
              <input
                type="number"
                min={1}
                max={24}
                aria-label={t.homeLookupLimitLabel}
                value={homeLookupLimit}
                onChange={(e) => onHomeLookupLimitChange(clampLimit(e.target.value, 3))}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="lg:col-span-2">
        <LocalizedFieldsInput
          title={`${t.localizedFieldsTitle} (${t.seoSectionTitle})`}
          value={translations}
          onChange={onTranslationsChange}
          fields={[
            { key: "brand_name", label: t.companyNameLabel, placeholder: brandName },
            { key: "tagline", label: "Tagline", placeholder: tagline },
            { key: "seo_title", label: t.seoTitleLabel, placeholder: seoTitle },
            {
              key: "seo_description",
              label: t.seoDescLabel,
              multiline: true,
              placeholder: seoDescription,
            },
            { key: "seo_keywords", label: t.seoKeywordsLabel, placeholder: seoKeywords },
          ]}
        />
      </div>
    </div>
  );
}
