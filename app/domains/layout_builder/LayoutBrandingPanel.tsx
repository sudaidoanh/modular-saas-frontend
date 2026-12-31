import { useRef } from "react";
import {
  Button,
  Code,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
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

const MONO_STYLE = {
  input: {
    fontFamily: "var(--mantine-font-family-monospace)",
    fontSize: "var(--mantine-font-size-xs)",
  },
};

function clampLimit(raw: string, fallback: number): number {
  const num = Number(raw);
  return Number.isFinite(num) ? Math.min(24, Math.max(1, Math.trunc(num))) : fallback;
}

export function LayoutBrandingPanel(props: LayoutBrandingPanelProps) {
  const { locale, t } = useLocale();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const trimmedLogo = props.logoUrl.trim();
  const logoInvalid = trimmedLogo.length > 0 && !isSafeAssetUrl(trimmedLogo);
  const resolvedLogo = resolveAssetUrl(trimmedLogo);
  const removeLogoLabel = locale === "vi" ? "Xóa logo" : "Remove logo";

  const limitFields = [
    {
      label: t.homeFeaturedLimitLabel,
      value: props.homeFeaturedLimit,
      fallback: 4,
      onChange: props.onHomeFeaturedLimitChange,
    },
    {
      label: t.homeBlogLimitLabel,
      value: props.homeBlogLimit,
      fallback: 3,
      onChange: props.onHomeBlogLimitChange,
    },
    {
      label: t.homeLookupLimitLabel,
      value: props.homeLookupLimit,
      fallback: 3,
      onChange: props.onHomeLookupLimitChange,
    },
  ];

  return (
    <Stack gap="lg">
      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
        <Paper withBorder radius="md" p="lg" component="section">
          <Stack gap="sm">
            <Title order={2} size="sm">
              {t.companyNameLabel}
            </Title>
            <TextInput
              name="brand_name"
              aria-label={t.companyNameLabel}
              value={props.brandName}
              onChange={(e) => props.onBrandNameChange(e.currentTarget.value)}
              size="sm"
            />
            <TextInput
              name="tagline"
              aria-label="Tagline"
              value={props.tagline}
              onChange={(e) => props.onTaglineChange(e.currentTarget.value)}
              size="sm"
            />
            <Group gap="sm" align="center">
              <input
                type="color"
                aria-label="Accent color"
                value={props.accentColor}
                onChange={(e) => props.onAccentColorChange(e.target.value)}
                className="h-8 w-12 cursor-pointer rounded"
                style={{ border: "1px solid var(--mantine-color-default-border)" }}
              />
              <Code fz="xs">{props.accentColor}</Code>
            </Group>

            <Divider my={4} />

            <Stack gap="xs">
              <Group justify="space-between" align="center" gap="xs">
                <Text size="xs" fw={600}>
                  {t.companyLogoLabel}
                </Text>
                {trimmedLogo && props.canEdit && (
                  <Button
                    type="button"
                    variant="subtle"
                    color="red"
                    size="compact-xs"
                    leftSection={<X className="h-3 w-3" aria-hidden="true" />}
                    onClick={() => props.onLogoUrlChange("")}
                  >
                    {removeLogoLabel}
                  </Button>
                )}
              </Group>

              <Group align="flex-start" gap="sm" wrap="nowrap">
                <Paper
                  withBorder
                  radius="md"
                  w={48}
                  h={48}
                  className="flex shrink-0 items-center justify-center"
                >
                  {resolvedLogo ? (
                    <img
                      src={resolvedLogo}
                      alt={props.brandName || t.companyLogoLabel}
                      data-testid="builder-logo-preview"
                      className="h-10 w-10 rounded object-contain"
                    />
                  ) : (
                    <ImageIcon className="h-5 w-5 opacity-50" aria-hidden="true" />
                  )}
                </Paper>
                <TextInput
                  aria-label={t.companyLogoLabel}
                  placeholder="/images/logo-kuro.svg"
                  value={props.logoUrl}
                  error={logoInvalid ? t.invalidImageUrlError : undefined}
                  onChange={(e) => props.onLogoUrlChange(e.currentTarget.value)}
                  size="xs"
                  style={{ flex: 1, minWidth: 0 }}
                  styles={MONO_STYLE}
                />
              </Group>

              <Group gap="xs" wrap="wrap" align="center">
                <input
                  ref={fileInputRef}
                  type="file"
                  data-testid="builder-logo-file-input"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  disabled={!props.canEdit || props.uploadingLogo}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) props.onUploadLogo(file);
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="default"
                  size="xs"
                  disabled={!props.canEdit || props.uploadingLogo}
                  loading={props.uploadingLogo}
                  leftSection={<Upload className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {props.uploadingLogo ? t.companyLogoUploading : t.companyLogoUploadBtn}
                </Button>
                <Text size="11px" c="dimmed">
                  {t.companyLogoPresetsLabel}:
                </Text>
                {LOGO_IMAGE_PRESETS.map((preset) => (
                  <Button
                    key={preset.url}
                    type="button"
                    variant={trimmedLogo === preset.url ? "filled" : "default"}
                    color="teal"
                    size="compact-xs"
                    disabled={!props.canEdit}
                    onClick={() => props.onLogoUrlChange(preset.url)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </Group>
              <Text size="11px" c="dimmed">
                {t.companyLogoHint}
              </Text>
            </Stack>
          </Stack>
        </Paper>

        <Paper withBorder radius="md" p="lg" component="section">
          <Stack gap="sm">
            <Group gap="xs">
              <Search className="h-4 w-4 text-teal-600" aria-hidden="true" />
              <Title order={2} size="sm">
                {t.seoSectionTitle}
              </Title>
            </Group>
            <TextInput
              name="seo_title"
              label={t.seoTitleLabel}
              value={props.seoTitle}
              onChange={(e) => props.onSeoTitleChange(e.currentTarget.value)}
              size="xs"
            />
            <Textarea
              name="seo_description"
              label={t.seoDescLabel}
              rows={2}
              value={props.seoDescription}
              onChange={(e) => props.onSeoDescriptionChange(e.currentTarget.value)}
              size="xs"
            />
            <TextInput
              name="seo_keywords"
              label={t.seoKeywordsLabel}
              value={props.seoKeywords}
              onChange={(e) => props.onSeoKeywordsChange(e.currentTarget.value)}
              size="xs"
              styles={MONO_STYLE}
            />

            <Divider my={4} />

            <Stack gap="xs">
              <Group gap="xs">
                <Sliders className="h-4 w-4 text-teal-600" aria-hidden="true" />
                <Title order={3} size="xs">
                  {t.homepageLimitsTitle}
                </Title>
              </Group>
              <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
                {limitFields.map((field) => (
                  <TextInput
                    key={field.label}
                    type="number"
                    min={1}
                    max={24}
                    label={field.label}
                    value={String(field.value)}
                    onChange={(e) =>
                      field.onChange(clampLimit(e.currentTarget.value, field.fallback))
                    }
                    size="xs"
                    styles={MONO_STYLE}
                  />
                ))}
              </SimpleGrid>
            </Stack>
          </Stack>
        </Paper>
      </SimpleGrid>

      <LocalizedFieldsInput
        title={t.localizedFieldsTitle}
        value={props.translations}
        onChange={props.onTranslationsChange}
        fields={[
          { key: "brand_name", label: t.companyNameLabel, placeholder: props.brandName },
          { key: "tagline", label: "Tagline", placeholder: props.tagline },
          { key: "seo_title", label: t.seoTitleLabel, placeholder: props.seoTitle },
          {
            key: "seo_description",
            label: t.seoDescLabel,
            multiline: true,
            placeholder: props.seoDescription,
          },
          { key: "seo_keywords", label: t.seoKeywordsLabel, placeholder: props.seoKeywords },
        ]}
      />
    </Stack>
  );
}
