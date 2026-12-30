import { Badge, Button, Card, Divider, Group, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import { ArrowRight, Building2 } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Product } from "~/core/schemas";
import { formatMoney, resolveProductImage } from "~/core/tenant/tenantHost";

interface ProductCardProps {
  product: Product;
  branchName: string | null | undefined;
  accent: string;
  ctaLabel?: string;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({
  product,
  branchName,
  accent,
  ctaLabel,
  onAddToCart,
}: ProductCardProps) {
  const { locale, t } = useLocale();
  const productImg = resolveProductImage(product.image_url, product.sku, product.category_slug);
  const productHref = `${APP_ROUTES.PRODUCTS_BASE}/${encodeURIComponent(product.sku)}`;
  const rawCta = ctaLabel?.trim() || "";
  const resolvedCta =
    !rawCta || (locale === "vi" && /^add to cart$/i.test(rawCta)) ? t.addToCartBtn : rawCta;

  return (
    <Card
      withBorder
      radius="md"
      padding="md"
      className="group flex min-w-0 flex-col justify-between"
    >
      <Card.Section
        style={{ borderBottom: "1px solid var(--mantine-color-default-border)" }}
        className="overflow-hidden"
      >
        <Link to={productHref} className="block overflow-hidden">
          <img
            src={productImg}
            alt={product.name}
            className="h-44 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        </Link>
      </Card.Section>

      <Stack justify="space-between" gap="sm" mt="sm" className="flex-1">
        <Stack gap={6}>
          <Group justify="space-between" gap="xs" wrap="nowrap">
            <Text size="xs" ff="monospace" c="dimmed" truncate>
              {product.sku}
            </Text>
            {product.category_name && (
              <Badge variant="light" color="gray" size="xs" className="shrink-0">
                {product.category_name}
              </Badge>
            )}
          </Group>

          <Title order={3} size="h5" lh={1.3}>
            <Link to={productHref} className="hover:underline">
              {product.name}
            </Link>
          </Title>

          <Text size="xs" c="dimmed" lineClamp={2} lh={1.5}>
            {product.description}
          </Text>

          {branchName && (
            <Badge
              variant="light"
              color="teal"
              size="xs"
              ff="monospace"
              w="fit-content"
              leftSection={<Building2 className="h-3 w-3 shrink-0" aria-hidden="true" />}
            >
              {branchName}
            </Badge>
          )}

          <div>
            <Link
              to={productHref}
              className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
              style={{ color: accent }}
            >
              {t.viewDetailsBtn}
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </Stack>

        <div>
          <Divider mb="sm" />
          <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
            <div className="min-w-0">
              <Text fw={700} size="md" lh={1.2}>
                {formatMoney(product.price_cents, product.currency)}
              </Text>
              <Text size="xs" c="dimmed">
                {product.stock_qty} {t.inStock}
              </Text>
            </div>
            <Button
              type="button"
              size="xs"
              onClick={() => onAddToCart(product)}
              disabled={product.stock_qty <= 0}
              style={{ backgroundColor: accent, color: "#ffffff" }}
              className="shrink-0"
            >
              {resolvedCta}
            </Button>
          </Group>
        </div>
      </Stack>
    </Card>
  );
}
