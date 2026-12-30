import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Button,
  Container,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useNavigate, useSearchParams } from "react-router";
import { Search } from "lucide-react";
import { commerceApi, portalApi } from "~/core/api/domainApis";
import { APP_ROUTES, PAGINATION, PAGINATION_LIMITS, SEO_DEFAULTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PortalBundle, Product } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { ProductCard } from "./ProductCard";
import { StorefrontCartDrawer, type CartItem } from "./StorefrontCartDrawer";
import { TenantPublicShell } from "./TenantPublicShell";

export interface PublicCatalogViewProps {
  initialPortal: PortalBundle | null;
  initialItems: Product[];
  initialTotal: number;
  initialQuery?: string;
  initialCategory?: string;
  initialBranchId?: string;
  initialPage?: number;
  initialPageSize?: number;
}

export function PublicCatalogView({
  initialPortal,
  initialItems,
  initialTotal,
  initialQuery = "",
  initialCategory = "",
  initialBranchId = "",
  initialPage = 1,
  initialPageSize = PAGINATION.STOREFRONT_PRODUCTS_PAGE_SIZE,
}: PublicCatalogViewProps) {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [portal, setPortal] = useState<PortalBundle | null>(initialPortal);
  const [items, setItems] = useState<Product[]>(initialItems);
  const [total, setTotal] = useState<number>(initialTotal);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState(
    () => searchParams.get("category") ?? initialCategory
  );
  const [branchId, setBranchId] = useState(initialBranchId);
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  const searchParamsKey = searchParams.toString();
  const companySlug = portal?.company.slug || initialPortal?.company.slug;
  const mountedRef = useRef(false);
  const lastUrlCategoryRef = useRef(searchParams.get("category") || "");
  const loadedLocaleRef = useRef<string>(locale);

  useEffect(() => {
    const urlCategory = new URLSearchParams(searchParamsKey).get("category") || "";
    if (urlCategory === lastUrlCategoryRef.current) return;
    lastUrlCategoryRef.current = urlCategory;
    setActiveCategory(urlCategory);
    setPage(1);
  }, [searchParamsKey]);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!companySlug) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    commerceApi
      .publicCatalog(companySlug, {
        q: searchQuery.trim() || undefined,
        category: activeCategory || undefined,
        branchId: branchId || undefined,
        lang: locale,
        page,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setItems(res.items);
          setTotal(res.total);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Load failed");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companySlug, searchQuery, activeCategory, branchId, locale, page, pageSize]);

  useEffect(() => {
    if (loadedLocaleRef.current === locale || !companySlug) return;
    loadedLocaleRef.current = locale;
    let cancelled = false;
    portalApi
      .publicPortal(companySlug, locale)
      .then((next) => {
        if (!cancelled) setPortal(next);
      })
      .catch(() => {
        // Keep current portal shell on background refresh failure
      });
    return () => {
      cancelled = true;
    };
  }, [locale, companySlug]);

  const branchNameById = useMemo(
    () => new Map((portal?.branches || []).map((b) => [b.id, b.name])),
    [portal?.branches]
  );

  function selectCategory(slug: string) {
    lastUrlCategoryRef.current = slug;
    setActiveCategory(slug);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (slug) next.set("category", slug);
    else next.delete("category");
    setSearchParams(next, { replace: true });
  }

  function addToCart(p: Product) {
    setCart((prev) => ({
      ...prev,
      [p.id]: { product: p, qty: (prev[p.id]?.qty || 0) + 1 },
    }));
    setCartOpen(true);
  }

  function removeFromCart(id: string) {
    setCart((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  const cartItems = Object.values(cart);
  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.price_cents * item.qty, 0);

  async function submitCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!cartItems.length) return;
    setCheckingOut(true);
    setError("");
    try {
      const order = await commerceApi.createOrder({
        branch_id: branchId || portal?.branches[0]?.id,
        customer_name: customerName,
        customer_email: customerEmail,
        items: cartItems.map((ci) => ({ product_id: ci.product.id, quantity: ci.qty })),
      });
      setCart({});
      navigate(APP_ROUTES.CHECKOUT, { state: { order, brand: portal?.ui_config.brand_name } });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setCheckingOut(false);
    }
  }

  if (!portal) {
    return (
      <Container size="sm" py="xl">
        <Paper withBorder radius="md" p="xl" ta="center">
          <Text size="sm" c="dimmed">
            {t.recordNotFound}
          </Text>
        </Paper>
      </Container>
    );
  }

  const accent = portal.ui_config.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const visibleCategories = portal.categories.filter((c) => c.is_visible);

  return (
    <TenantPublicShell
      portal={portal}
      activePath={APP_ROUTES.PUBLIC_CATALOG}
      pageTitle={t.publicCatalogTitle}
      cartCount={cartCount}
      onOpenCart={() => setCartOpen(true)}
      showCartButton
    >
      <Stack component="section" gap="md">
        <div>
          <Title order={1} size="h2">
            {t.publicCatalogTitle}
          </Title>
          <Text size="xs" c="dimmed" mt={2}>
            {t.publicCatalogSubtitle}
          </Text>
        </div>

        <Group gap="sm" align="stretch" wrap="wrap">
          <TextInput
            type="search"
            size="sm"
            flex={1}
            miw={{ base: "100%", sm: 280 }}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.currentTarget.value);
              setPage(1);
            }}
            placeholder={t.catalogSearchPlaceholder}
            aria-label={t.catalogSearchPlaceholder}
            leftSection={<Search className="h-4 w-4" aria-hidden="true" />}
          />
          {portal.branches.length > 0 && (
            <NativeSelect
              size="sm"
              miw={{ base: "100%", sm: 220 }}
              value={branchId}
              aria-label={t.allBranches}
              onChange={(e) => {
                setBranchId(e.currentTarget.value);
                setPage(1);
              }}
              data={[
                { value: "", label: t.allBranches },
                ...portal.branches.map((b) => ({
                  value: b.id,
                  label: `${b.name} (${b.city})`,
                })),
              ]}
            />
          )}
        </Group>

        <Group gap="xs" wrap="wrap">
          <Button
            type="button"
            radius="xl"
            size="compact-xs"
            variant={activeCategory === "" ? "filled" : "default"}
            style={
              activeCategory === "" ? { backgroundColor: accent, color: "#ffffff" } : undefined
            }
            onClick={() => selectCategory("")}
          >
            {t.publicCatalogAllCategories}
          </Button>
          {visibleCategories.map((cat) => (
            <Button
              key={cat.id}
              type="button"
              radius="xl"
              size="compact-xs"
              variant={activeCategory === cat.slug ? "filled" : "default"}
              style={
                activeCategory === cat.slug
                  ? { backgroundColor: accent, color: "#ffffff" }
                  : undefined
              }
              onClick={() => selectCategory(cat.slug)}
            >
              {cat.name}
            </Button>
          ))}
        </Group>

        {error && (
          <Alert color="red" variant="light" radius="md">
            <Text size="xs">{error}</Text>
          </Alert>
        )}

        {items.length === 0 ? (
          <Paper withBorder radius="md" p="xl" ta="center">
            <Text size="sm" c="dimmed">
              {loading ? t.loadingRecord : t.publicCatalogEmpty}
            </Text>
          </Paper>
        ) : (
          <SimpleGrid
            cols={{ base: 1, sm: 2, xl: 3 }}
            spacing="md"
            style={loading ? { opacity: 0.7 } : undefined}
          >
            {items.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                branchName={p.branch_name || (p.branch_id ? branchNameById.get(p.branch_id) : null)}
                accent={accent}
                onAddToCart={addToCart}
              />
            ))}
          </SimpleGrid>
        )}

        <PaginationBar
          page={page}
          pageSize={pageSize}
          total={total}
          maxPage={PAGINATION_LIMITS.MAX_PAGE}
          pageSizeOptions={PAGINATION_LIMITS.PUBLIC_CATALOG_PAGE_SIZES}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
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
