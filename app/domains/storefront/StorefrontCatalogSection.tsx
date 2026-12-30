import { useMemo } from "react";
import { Badge, Button, Group, Paper, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { HomepageBlock, PortalBundle, Product } from "~/core/schemas";
import { ProductCard } from "./ProductCard";

interface StorefrontCatalogSectionProps {
  bundle: PortalBundle;
  featured: HomepageBlock | undefined;
  accent: string;
  onAddToCart: (product: Product) => void;
}

export function StorefrontCatalogSection({
  bundle,
  featured,
  accent,
  onAddToCart,
}: StorefrontCatalogSectionProps) {
  const { locale, t } = useLocale();
  const ui = bundle.ui_config;
  const displayTagline = ui.translations?.[locale]?.tagline?.trim() || ui.tagline;
  const rawFeaturedTitle = featured?.title?.trim() || "";
  const featuredTitle =
    !rawFeaturedTitle || (locale === "vi" && /^featured products?$/i.test(rawFeaturedTitle))
      ? t.featuredProductsTitle
      : rawFeaturedTitle;
  const rawFeaturedCta = featured?.cta_label?.trim() || "";
  const featuredCtaLabel =
    !rawFeaturedCta || (locale === "vi" && /^add to cart$/i.test(rawFeaturedCta))
      ? t.addToCartBtn
      : rawFeaturedCta;

  const branchNameById = useMemo(
    () => new Map(bundle.branches.map((b) => [b.id, b.name])),
    [bundle.branches]
  );

  const featuredLimit = Math.max(1, ui.home_featured_limit || 4);
  const featuredProducts = useMemo(
    () => bundle.products.slice(0, featuredLimit),
    [bundle.products, featuredLimit]
  );
  const totalProducts = bundle.total_products ?? bundle.products.length;
  const visibleCategories = useMemo(
    () => bundle.categories.filter((c) => c.is_visible),
    [bundle.categories]
  );

  return (
    <Stack component="section" id="catalog" gap="md">
      <Group justify="space-between" align="flex-end" gap="sm" wrap="wrap">
        <div>
          <Group gap="xs" wrap="wrap">
            <Title order={2} size="h3">
              {featuredTitle}
            </Title>
            <Badge
              variant="light"
              color="gray"
              size="sm"
              ff="monospace"
              data-testid="catalog-count"
            >
              {totalProducts}
            </Badge>
          </Group>
          <Text size="xs" c="dimmed" mt={2}>
            {featured?.subtitle || displayTagline}
          </Text>
        </div>

        <Button
          component={Link}
          to={APP_ROUTES.PUBLIC_CATALOG}
          variant="default"
          size="xs"
          data-testid="view-all-catalog-link"
          rightSection={<ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        >
          {t.viewAllCatalogBtn} ({totalProducts})
        </Button>
      </Group>

      {visibleCategories.length > 0 && (
        <Group gap="xs" wrap="wrap">
          <Button
            component={Link}
            to={APP_ROUTES.PUBLIC_CATALOG}
            radius="xl"
            size="compact-xs"
            style={{ backgroundColor: accent, color: "#ffffff" }}
          >
            {t.allCategories}
          </Button>
          {visibleCategories.map((cat) => (
            <Button
              key={cat.id}
              component={Link}
              to={`${APP_ROUTES.PUBLIC_CATALOG}?category=${encodeURIComponent(cat.slug)}`}
              variant="default"
              radius="xl"
              size="compact-xs"
            >
              {cat.name}
            </Button>
          ))}
        </Group>
      )}

      {featuredProducts.length === 0 ? (
        <Paper withBorder radius="md" p="xl" ta="center">
          <Text size="sm" c="dimmed">
            {t.publicCatalogEmpty}
          </Text>
        </Paper>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, xl: 4 }} spacing="md">
          {featuredProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              branchName={p.branch_name || (p.branch_id ? branchNameById.get(p.branch_id) : null)}
              accent={accent}
              ctaLabel={featuredCtaLabel}
              onAddToCart={onAddToCart}
            />
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
}
