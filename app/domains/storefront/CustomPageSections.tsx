import { Badge, Card, Group, Paper, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { Building2, MapPin, User } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch, CustomPageSection, Product } from "~/core/schemas";
import {
  SafeCtaButton,
  SafeRichTextBody,
  SectionHeader,
  pickBilingual,
} from "./CustomPageContentParts";
import { ProductCard } from "./ProductCard";

export interface CustomPageSectionsProps {
  sections: CustomPageSection[];
  branches: Branch[];
  products: Product[];
  accent: string;
  onAddToCart: (product: Product) => void;
}

export function CustomPageSections({
  sections,
  branches,
  products,
  accent,
  onAddToCart,
}: CustomPageSectionsProps) {
  const { locale, t } = useLocale();
  const branchNameById = new Map(branches.map((b) => [b.id, b.name]));

  return (
    <Stack gap="xl">
      {sections.map((section) => {
        const heading = pickBilingual(section.heading, section.heading_vi, locale);
        const body = pickBilingual(section.body, section.body_vi, locale);
        const ctaLabel = pickBilingual(section.cta_label, section.cta_label_vi, locale);

        if (section.type === "hero") {
          return (
            <Paper
              key={section.id}
              component="section"
              withBorder
              radius="lg"
              p={{ base: "lg", sm: "xl" }}
              style={{ borderTop: `4px solid ${accent}` }}
            >
              <Stack gap="md" align="flex-start">
                {heading && (
                  <Title order={2} size="h2">
                    {heading}
                  </Title>
                )}
                {body && (
                  <Text size="md" c="dimmed" lh={1.7} className="max-w-2xl whitespace-pre-line">
                    {body}
                  </Text>
                )}
                <SafeCtaButton label={ctaLabel} href={section.cta_href} accent={accent} />
              </Stack>
            </Paper>
          );
        }

        if (section.type === "rich_text") {
          return (
            <Paper key={section.id} component="section" withBorder radius="md" p="lg">
              <Stack gap="sm">
                {heading && (
                  <Title order={2} size="h3">
                    {heading}
                  </Title>
                )}
                <SafeRichTextBody body={body} />
              </Stack>
            </Paper>
          );
        }

        if (section.type === "cards") {
          return (
            <Stack key={section.id} component="section" gap="md">
              <SectionHeader heading={heading} body={body} />
              <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                {(section.items ?? []).map((item, idx) => (
                  <Card key={idx} withBorder radius="md" padding="md">
                    <Stack gap={6}>
                      <Title order={3} size="h5">
                        {pickBilingual(item.title, item.title_vi, locale)}
                      </Title>
                      <Text size="sm" c="dimmed" lh={1.6}>
                        {pickBilingual(item.description, item.description_vi, locale)}
                      </Text>
                    </Stack>
                  </Card>
                ))}
              </SimpleGrid>
            </Stack>
          );
        }

        if (section.type === "cta_banner") {
          return (
            <Paper
              key={section.id}
              component="section"
              radius="lg"
              p={{ base: "lg", sm: "xl" }}
              style={{ backgroundColor: accent, color: "#ffffff" }}
            >
              <Group justify="space-between" align="center" gap="md" wrap="wrap">
                <Stack gap={6} className="max-w-xl">
                  {heading && (
                    <Title order={2} size="h3" c="white">
                      {heading}
                    </Title>
                  )}
                  {body && (
                    <Text size="sm" c="white" style={{ opacity: 0.92 }}>
                      {body}
                    </Text>
                  )}
                </Stack>
                <SafeCtaButton label={ctaLabel} href={section.cta_href} accent={accent} inverted />
              </Group>
            </Paper>
          );
        }

        if (section.type === "branches") {
          return (
            <Stack key={section.id} component="section" gap="md">
              <SectionHeader heading={heading} body={body} />
              {branches.length === 0 ? (
                <Paper withBorder radius="md" p="lg" ta="center">
                  <Text size="sm" c="dimmed">
                    {t.customPageNoBranches}
                  </Text>
                </Paper>
              ) : (
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                  {branches.map((branch) => (
                    <Card key={branch.id} withBorder radius="md" padding="md">
                      <Stack gap={6}>
                        <Group justify="space-between" gap="xs" wrap="nowrap">
                          <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
                            <Building2
                              className="h-4 w-4 shrink-0"
                              style={{ color: accent }}
                              aria-hidden="true"
                            />
                            <Text size="sm" fw={700} truncate>
                              {branch.name}
                            </Text>
                          </Group>
                          {branch.is_headquarters && (
                            <Badge size="xs" variant="light" color="teal">
                              {t.customPageHqBadge}
                            </Badge>
                          )}
                        </Group>
                        <Group gap={6} wrap="nowrap" align="flex-start">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
                          <Text size="xs" c="dimmed">
                            {branch.address ? `${branch.address}, ${branch.city}` : branch.city}
                          </Text>
                        </Group>
                        {branch.manager_name && (
                          <Group gap={6} wrap="nowrap">
                            <User className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
                            <Text size="xs" c="dimmed">
                              {branch.manager_name}
                            </Text>
                          </Group>
                        )}
                      </Stack>
                    </Card>
                  ))}
                </SimpleGrid>
              )}
            </Stack>
          );
        }

        const catFilter = section.category_slug?.trim();
        const filtered = catFilter
          ? products.filter((p) => p.category_slug === catFilter)
          : products;

        return (
          <Stack key={section.id} component="section" gap="md">
            <SectionHeader heading={heading} body={body} />
            {filtered.length === 0 ? (
              <Paper withBorder radius="md" p="lg" ta="center">
                <Text size="sm" c="dimmed">
                  {t.customPageNoProducts}
                </Text>
              </Paper>
            ) : (
              <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }} spacing="md">
                {filtered.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    branchName={
                      product.branch_name ||
                      (product.branch_id ? branchNameById.get(product.branch_id) : null)
                    }
                    accent={accent}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </SimpleGrid>
            )}
          </Stack>
        );
      })}
    </Stack>
  );
}
