import { Button, List, Stack, Text, Title } from "@mantine/core";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import type { Locale } from "~/core/i18n/types";
import { isSafeHref } from "~/core/tenant/tenantHost";

export function pickBilingual(en: string | undefined, vi: string | undefined, locale: Locale) {
  return (locale === "vi" && vi?.trim()) || en?.trim() || "";
}

export function SectionHeader({ heading, body }: { heading: string; body: string }) {
  if (!heading && !body) return null;
  return (
    <div>
      {heading && (
        <Title order={2} size="h3">
          {heading}
        </Title>
      )}
      {body && (
        <Text size="sm" c="dimmed" mt={4}>
          {body}
        </Text>
      )}
    </div>
  );
}

export function SafeCtaButton({
  label,
  href,
  accent,
  inverted = false,
}: {
  label: string;
  href?: string;
  accent: string;
  inverted?: boolean;
}) {
  const trimmedLabel = label.trim();
  const trimmedHref = href?.trim() || "";
  if (!trimmedLabel || !isSafeHref(trimmedHref)) return null;

  const buttonStyle = inverted
    ? { backgroundColor: "#ffffff", color: accent }
    : { backgroundColor: accent, color: "#ffffff" };
  const icon = <ArrowRight className="h-4 w-4" aria-hidden="true" />;

  if (trimmedHref.startsWith("/")) {
    return (
      <Button component={Link} to={trimmedHref} size="sm" style={buttonStyle} rightSection={icon}>
        {trimmedLabel}
      </Button>
    );
  }
  const external = /^https?:\/\//i.test(trimmedHref);
  return (
    <Button
      component="a"
      href={trimmedHref}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      size="sm"
      style={buttonStyle}
      rightSection={icon}
    >
      {trimmedLabel}
    </Button>
  );
}

export function SafeRichTextBody({ body }: { body: string }) {
  const blocks = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  if (blocks.length === 0) return null;

  return (
    <Stack gap="sm">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        if (lines.length > 0 && lines.every((line) => /^[-*]\s+/.test(line))) {
          return (
            <List key={bIdx} size="sm" spacing="xs" withPadding>
              {lines.map((line, lIdx) => (
                <List.Item key={lIdx}>{line.replace(/^[-*]\s+/, "")}</List.Item>
              ))}
            </List>
          );
        }
        return (
          <Text key={bIdx} size="sm" lh={1.75} className="whitespace-pre-line">
            {block}
          </Text>
        );
      })}
    </Stack>
  );
}
