import { Button, Group, Paper, Stack, Text, TextInput } from "@mantine/core";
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
    <Stack gap="xs" style={{ flex: 1, minWidth: 0 }}>
      <TextInput
        id={inputId}
        label={label}
        value={value}
        aria-invalid={Boolean(error)}
        placeholder={placeholder}
        error={
          error ? (
            <span role="alert" data-testid={errorTestId}>
              {error}
            </span>
          ) : undefined
        }
        styles={{
          input: {
            fontFamily: "var(--mantine-font-family-monospace)",
            fontSize: "var(--mantine-font-size-xs)",
          },
        }}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <Stack gap={4}>
        <Text size="11px" fw={500} c="dimmed">
          {t.imagePresetLabel}
        </Text>
        <Group gap={6} wrap="wrap">
          {presets.map((preset) => (
            <Button
              key={preset.url}
              type="button"
              size="compact-xs"
              variant={value === preset.url ? "light" : "default"}
              onClick={() => onChange(preset.url)}
            >
              {preset.label}
            </Button>
          ))}
        </Group>
      </Stack>
    </Stack>
  );

  return (
    <Stack gap="xs" className="sm:col-span-2">
      {variant === "video" ? (
        <>
          <Paper withBorder radius="md" className="aspect-video max-w-md overflow-hidden">
            <img
              src={previewSrc}
              alt={alt}
              data-testid={previewTestId}
              className="h-full w-full object-cover"
            />
          </Paper>
          {inputAndPresets}
        </>
      ) : (
        <Group align="flex-start" gap="sm" wrap="wrap">
          <Paper withBorder radius="md" className="h-20 w-20 shrink-0 overflow-hidden">
            <img
              src={previewSrc}
              alt={alt}
              data-testid={previewTestId}
              className="h-full w-full object-cover"
            />
          </Paper>
          {inputAndPresets}
        </Group>
      )}
    </Stack>
  );
}
