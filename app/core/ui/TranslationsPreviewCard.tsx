import { Badge, Group, Paper, SimpleGrid, Stack, Text, Title } from "@mantine/core";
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
    <Paper
      withBorder
      radius="md"
      p="md"
      component="section"
      data-testid="translations-preview-card"
    >
      <Stack gap="sm">
        <Group gap="xs">
          <Languages className="h-4 w-4 text-teal-600" aria-hidden="true" />
          <Title order={2} size="xs" tt="uppercase" c="dimmed">
            {t.localizedFieldsTitle}
          </Title>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          {LOCALES.map((lang) => {
            const bucket = safeMap[lang] ?? {};
            const entries = fields
              .map((f) => ({ label: f.label, value: bucket[f.key]?.trim() || "" }))
              .filter((entry) => entry.value.length > 0);

            return (
              <Paper
                key={lang}
                withBorder
                radius="sm"
                p="sm"
                data-testid={`translations-preview-${lang}`}
              >
                <Stack gap="xs">
                  <Group justify="space-between" align="center">
                    <Badge
                      size="xs"
                      variant="light"
                      color={entries.length > 0 ? "teal" : "gray"}
                      ff="monospace"
                    >
                      {lang === "en" ? t.localizedTabEn : t.localizedTabVi}
                    </Badge>
                    {entries.length > 0 && (
                      <span className="h-1.5 w-1.5 rounded-full bg-teal-600" aria-hidden="true" />
                    )}
                  </Group>

                  {entries.length === 0 ? (
                    <Text size="xs" fs="italic" c="dimmed">
                      —
                    </Text>
                  ) : (
                    <Stack gap={6} component="dl" m={0}>
                      {entries.map((entry) => (
                        <div key={entry.label}>
                          <Text component="dt" size="10px" fw={600} tt="uppercase" c="dimmed">
                            {entry.label}
                          </Text>
                          <Text
                            component="dd"
                            size="xs"
                            m={0}
                            mt={2}
                            className="whitespace-pre-wrap"
                          >
                            {entry.value}
                          </Text>
                        </div>
                      ))}
                    </Stack>
                  )}
                </Stack>
              </Paper>
            );
          })}
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
