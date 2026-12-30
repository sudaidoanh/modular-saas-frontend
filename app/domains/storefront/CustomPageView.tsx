import React, { useEffect, useRef, useState } from "react";
import { Box, Button, Container, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { FileQuestion } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { commerceApi, publicSeoApi } from "~/core/api/domainApis";
import { APP_ROUTES, SEO_DEFAULTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Product, PublicCustomPage } from "~/core/schemas";
import { pickBilingual } from "./CustomPageContentParts";
import { CustomPageSections } from "./CustomPageSections";
import { StorefrontCartDrawer, type CartItem } from "./StorefrontCartDrawer";
import { TenantPublicShell } from "./TenantPublicShell";

export interface CustomPageViewProps {
  detail: PublicCustomPage | null;
}

export function CustomPageView({ detail: initialDetail }: CustomPageViewProps) {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<PublicCustomPage | null>(initialDetail);
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const loadedLocaleRef = useRef<string>(locale);

  useEffect(() => {
    setDetail(initialDetail);
  }, [initialDetail]);

  const pageSlug = detail?.page.slug;
  const companySlug = detail?.company.slug;

  useEffect(() => {
    if (loadedLocaleRef.current === locale || !pageSlug || !companySlug) return;
    loadedLocaleRef.current = locale;
    let cancelled = false;
    publicSeoApi
      .getCustomPage(pageSlug, companySlug, locale)
      .then((fresh) => {
        if (!cancelled) setDetail(fresh);
      })
      .catch(() => {
        // Keep current page payload and inline EN/VI fields on background refresh failure
      });
    return () => {
      cancelled = true;
    };
  }, [locale, pageSlug, companySlug]);

  function addToCart(product: Product) {
    setCart((prev) => ({
      ...prev,
      [product.id]: { product, qty: (prev[product.id]?.qty || 0) + 1 },
    }));
    setCartOpen(true);
  }

  function removeFromCart(productId: string) {
    setCart((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  }

  const cartItems = Object.values(cart);
  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.price_cents * item.qty, 0);

  async function submitCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!cartItems.length || !detail) return;
    setCheckingOut(true);
    setError("");
    try {
      const order = await commerceApi.createOrder({
        branch_id: detail.branches[0]?.id,
        customer_name: customerName,
        customer_email: customerEmail,
        items: cartItems.map((ci) => ({ product_id: ci.product.id, quantity: ci.qty })),
      });
      setCart({});
      navigate(APP_ROUTES.CHECKOUT, { state: { order, brand: detail.ui_config.brand_name } });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setCheckingOut(false);
    }
  }

  if (!detail) {
    return (
      <Box mih="100vh" className="overflow-x-clip">
        <Container size="sm" py={64}>
          <Paper withBorder radius="lg" p="xl" ta="center" data-testid="custom-page-404">
            <Stack align="center" gap="md">
              <FileQuestion
                className="h-10 w-10"
                style={{ color: "var(--mantine-color-dimmed)" }}
                aria-hidden="true"
              />
              <Title order={1} size="h3">
                {t.customPageNotFoundTitle}
              </Title>
              <Text size="sm" c="dimmed">
                {t.customPageNotFoundDesc}
              </Text>
              <Button component={Link} to={APP_ROUTES.HOME} size="xs">
                {t.backToPortal}
              </Button>
            </Stack>
          </Paper>
        </Container>
      </Box>
    );
  }

  const { page, ui_config: ui, branches, products } = detail;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const displayBrand = ui.translations?.[locale]?.brand_name?.trim() || ui.brand_name;
  const displayTitle = pickBilingual(page.title, page.title_vi, locale) || page.slug;
  const displaySubtitle = pickBilingual(page.subtitle, page.subtitle_vi, locale);
  const hasProductsSection = page.sections.some((s) => s.type === "products");

  return (
    <TenantPublicShell
      portal={detail}
      activePath={`${APP_ROUTES.PAGES_BASE}/${page.slug}`}
      pageTitle={displayTitle}
      cartCount={cartCount}
      onOpenCart={() => setCartOpen(true)}
      showCartButton={hasProductsSection || cartCount > 0}
    >
      <Stack gap="lg">
        <Group
          component="nav"
          aria-label="Breadcrumb"
          gap={6}
          wrap="wrap"
          style={{ color: "var(--mantine-color-dimmed)" }}
        >
          <Link to={APP_ROUTES.HOME} className="text-xs font-medium hover:underline">
            {displayBrand}
          </Link>
          <Text size="xs" c="dimmed">
            /
          </Text>
          <Text size="xs">{displayTitle}</Text>
        </Group>

        <div>
          <Title order={1} size="h1">
            {displayTitle}
          </Title>
          {displaySubtitle && (
            <Text size="md" c="dimmed" mt={4}>
              {displaySubtitle}
            </Text>
          )}
        </div>

        <CustomPageSections
          sections={page.sections}
          branches={branches}
          products={products}
          accent={accent}
          onAddToCart={addToCart}
        />
      </Stack>

      {cartOpen && (
        <StorefrontCartDrawer
          cartItems={cartItems}
          cartTotal={cartTotal}
          customerName={customerName}
          customerEmail={customerEmail}
          checkingOut={checkingOut}
          error={error}
          accent={accent}
          onClose={() => setCartOpen(false)}
          onRemoveItem={removeFromCart}
          onCustomerNameChange={setCustomerName}
          onCustomerEmailChange={setCustomerEmail}
          onSubmitCheckout={submitCheckout}
        />
      )}
    </TenantPublicShell>
  );
}
