import { useId, useState } from "react";
import { Group, Paper, Stack, Tabs, Text, TextInput, Textarea, ThemeIcon } from "@mantine/core";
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
    <Paper withBorder radius="md" p="md" component="section" data-testid="localized-fields-input">
      <Group justify="space-between" align="flex-start" gap="sm" mb="sm" wrap="wrap">
        <Group gap="xs" align="flex-start" wrap="nowrap">
          <ThemeIcon variant="light" color="teal" size="md" radius="md">
            <Languages className="h-4 w-4" aria-hidden="true" />
          </ThemeIcon>
          <div>
            <Text size="sm" fw={600}>
              {title || t.localizedFieldsTitle}
            </Text>
            <Text size="xs" c="dimmed">
              {t.localizedFieldsHint}
            </Text>
          </div>
        </Group>
      </Group>

      <Tabs
        value={activeLocale}
        onChange={(next) => {
          if (next === "en" || next === "vi") {
            setActiveLocale(next);
          }
        }}
      >
        <Tabs.List mb="md" aria-label={title || t.localizedFieldsTitle}>
          {SUPPORTED_LOCALES.map((lang) => {
            const populated = hasLocaleContent(lang);
            const tabLabel = lang === "en" ? t.localizedTabEn : t.localizedTabVi;

            return (
              <Tabs.Tab
                key={lang}
                value={lang}
                data-testid={`localized-tab-${lang}`}
                rightSection={
                  populated ? (
                    <span
                      data-testid={`localized-dot-${lang}`}
                      title={t.localizedHasContent}
                      className="h-1.5 w-1.5 rounded-full bg-teal-600"
                    />
                  ) : undefined
                }
              >
                {tabLabel}
              </Tabs.Tab>
            );
          })}
        </Tabs.List>

        <Tabs.Panel value={activeLocale}>
          <Stack gap="sm">
            {fields.map((field) => {
              const inputId = `${baseId}-${activeLocale}-${field.key}`;
              const fieldVal = activeValues[field.key] ?? "";
              const labelNode = (
                <Group component="span" justify="space-between" gap="xs" w="100%">
                  <span>{field.label}</span>{" "}
                  <Text
                    component="span"
                    aria-hidden="true"
                    size="10px"
                    ff="monospace"
                    tt="uppercase"
                    c="dimmed"
                  >
                    {activeLocale}
                  </Text>
                </Group>
              );

              if (field.multiline) {
                return (
                  <Textarea
                    key={field.key}
                    id={inputId}
                    rows={3}
                    label={labelNode}
                    labelProps={{ style: { width: "100%" } }}
                    value={fieldVal}
                    placeholder={field.placeholder}
                    onChange={(event) => handleFieldChange(field.key, event.currentTarget.value)}
                  />
                );
              }

              return (
                <TextInput
                  key={field.key}
                  id={inputId}
                  label={labelNode}
                  labelProps={{ style: { width: "100%" } }}
                  value={fieldVal}
                  placeholder={field.placeholder}
                  onChange={(event) => handleFieldChange(field.key, event.currentTarget.value)}
                />
              );
            })}
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Paper>
  );
}
