import { useEffect, useRef, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { BookOpen, Calendar, ShoppingBag, User, UserCheck } from "lucide-react";
import { Link } from "react-router";
import { publicSeoApi } from "~/core/api/domainApis";
import { APP_ROUTES, MODULE_KEYS, SEO_DEFAULTS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PublicBlogDetail } from "~/core/schemas";
import { resolveAssetUrl, resolveBlogCoverImage } from "~/core/tenant/tenantHost";
import { formatLocalizedDateTime, translateEnum } from "~/core/ui/StatusBadge";
import { ThemeToggle } from "~/core/ui/ThemeToggle";

export function BlogDetailView({ detail: initialDetail }: { detail: PublicBlogDetail | null }) {
  const { locale, t } = useLocale();
  const [detail, setDetail] = useState<PublicBlogDetail | null>(initialDetail);
  const loadedLocaleRef = useRef<string>(locale);

  useEffect(() => {
    setDetail(initialDetail);
  }, [initialDetail]);

  const slug = detail?.post.slug;
  const companySlug = detail?.company.slug;

  useEffect(() => {
    if (loadedLocaleRef.current === locale || !slug || !companySlug) return;
    loadedLocaleRef.current = locale;
    let cancelled = false;
    publicSeoApi
      .getBlogPost(slug, companySlug, locale)
      .then((fresh) => {
        if (!cancelled) setDetail(fresh);
      })
      .catch(() => {
        // Fallback seamlessly to inline translations[locale] when API reload is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [locale, slug, companySlug]);

  const localizedPost = detail?.post.translations?.[locale];
  const displayTitle = localizedPost?.title?.trim() || detail?.post.title || "";
  const localizedBrand =
    detail?.ui_config.translations?.[locale]?.brand_name?.trim() ||
    detail?.ui_config.brand_name ||
    "";

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (displayTitle && localizedBrand) {
      document.title = `${displayTitle} — ${localizedBrand}`;
    } else if (!detail) {
      document.title = t.articleNotFoundTitle;
    }
  }, [detail, displayTitle, localizedBrand, locale, t.articleNotFoundTitle]);

  if (!detail) {
    return (
      <Box mih="100vh" className="overflow-x-clip">
        <Container size="sm" py={64}>
          <Paper withBorder radius="lg" p="xl" ta="center">
            <Stack align="center" gap="md">
              <BookOpen
                className="h-10 w-10"
                style={{ color: "var(--mantine-color-dimmed)" }}
                aria-hidden="true"
              />
              <Title order={1} size="h3">
                {t.articleNotFoundTitle}
              </Title>
              <Text size="sm" c="dimmed">
                {t.articleNotFoundDesc}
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

  const { company, ui_config: ui, post } = detail;
  const displayExcerpt = localizedPost?.excerpt?.trim() || post.excerpt;
  const displayBody = localizedPost?.content_md?.trim() || post.content_md;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const safeLogoUrl = resolveAssetUrl(ui.logo_url);
  const rawCoverUrl = post.cover_image_url?.trim() || "";
  const safeCoverUrl = rawCoverUrl
    ? resolveAssetUrl(rawCoverUrl)
    : resolveBlogCoverImage(null, post.slug, company.industry);
  const formattedDate = formatLocalizedDateTime(post.published_at, locale, false);
  const hasCommerce = company.enabled_modules.includes(MODULE_KEYS.COMMERCE);

  return (
    <Box mih="100vh" className="max-w-full overflow-x-clip">
      <Box
        component="header"
        pos="sticky"
        top={0}
        className="max-w-full overflow-x-clip"
        style={{
          zIndex: 20,
          backgroundColor: "var(--mantine-color-body)",
          borderBottom: "1px solid var(--mantine-color-default-border)",
        }}
      >
        <Container size="md" py="xs">
          <Group justify="space-between" gap="sm" wrap="wrap">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              {safeLogoUrl ? (
                <img
                  src={safeLogoUrl}
                  alt={localizedBrand}
                  data-testid="tenant-brand-logo"
                  className="h-8 w-8 shrink-0 rounded-lg object-contain"
                />
              ) : (
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
              )}
              <div className="min-w-0">
                <Group gap={6} wrap="nowrap">
                  <Link
                    to={APP_ROUTES.HOME}
                    className="truncate text-base font-bold hover:underline"
                  >
                    {localizedBrand}
                  </Link>
                  <Badge
                    variant="light"
                    color="gray"
                    size="xs"
                    ff="monospace"
                    className="hidden shrink-0 sm:inline-flex"
                  >
                    {t.storefrontPlanBannerPrefix}: {translateEnum(company.plan_code, t)}
                  </Badge>
                </Group>
                <Text size="xs" c="dimmed" ff="monospace" truncate>
                  {company.slug}
                  {SUBDOMAINS.LOCALHOST_SUFFIX}
                </Text>
              </div>
            </Group>

            <Group gap={6} wrap="wrap">
              <ThemeToggle />
              <LanguageSwitcher />
              {hasCommerce && (
                <Button
                  component={Link}
                  to={`${APP_ROUTES.HOME}?openCart=1`}
                  size="xs"
                  leftSection={<ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  style={{ backgroundColor: accent, color: "#ffffff" }}
                >
                  {t.cartLabel}
                </Button>
              )}
              <Button
                component={Link}
                to={APP_ROUTES.MY_PORTAL}
                variant="default"
                size="xs"
                leftSection={<UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              >
                {t.myPortalLink}
              </Button>
              <Button component={Link} to={APP_ROUTES.HOME} variant="default" size="xs">
                {t.backToPortal}
              </Button>
            </Group>
          </Group>
        </Container>
      </Box>

      <Container component="main" size="md" py={{ base: "md", sm: "xl" }}>
        <Stack gap="lg">
          <Group
            component="nav"
            aria-label="Breadcrumb"
            gap={6}
            wrap="wrap"
            style={{ color: "var(--mantine-color-dimmed)" }}
          >
            <Link to={APP_ROUTES.HOME} className="text-xs font-medium hover:underline">
              {localizedBrand}
            </Link>
            <Text size="xs" c="dimmed">
              /
            </Text>
            <Link to={APP_ROUTES.PUBLIC_BLOG} className="text-xs hover:underline">
              {t.blogPublicTitle}
            </Link>
            <Text size="xs" c="dimmed">
              /
            </Text>
            <Text size="xs" ff="monospace" className="break-all">
              {post.slug}
            </Text>
          </Group>

          <Paper component="article" withBorder radius="lg" p={{ base: "md", sm: "xl" }}>
            <Stack gap="md">
              <Group gap="md" wrap="wrap">
                <Group gap={6} wrap="nowrap">
                  <User
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: "var(--mantine-color-dimmed)" }}
                    aria-hidden="true"
                  />
                  <Text size="xs" fw={500}>
                    {post.author_name}
                  </Text>
                </Group>
                <Group gap={6} wrap="nowrap">
                  <Calendar
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: "var(--mantine-color-dimmed)" }}
                    aria-hidden="true"
                  />
                  <Text size="xs" c="dimmed" ff="monospace">
                    <time dateTime={post.published_at}>{formattedDate}</time>
                  </Text>
                </Group>
                <Text size="xs" c="dimmed" ff="monospace" className="break-all">
                  /{post.slug}
                </Text>
              </Group>

              <Title order={1} size="h2">
                {displayTitle}
              </Title>

              {safeCoverUrl && (
                <Box
                  className="overflow-hidden rounded-xl"
                  style={{ border: "1px solid var(--mantine-color-default-border)" }}
                >
                  <img
                    src={safeCoverUrl}
                    alt={displayTitle}
                    className="aspect-video max-h-80 w-full object-cover"
                  />
                </Box>
              )}

              {displayExcerpt && (
                <Box pl="md" style={{ borderLeft: `3px solid ${accent}` }}>
                  <Text size="sm" c="dimmed" fs="italic">
                    {displayExcerpt}
                  </Text>
                </Box>
              )}

              <Divider />

              <Text size="sm" lh={1.8} className="break-words whitespace-pre-wrap">
                {displayBody}
              </Text>

              <Divider mt="md" />

              <Group gap="sm" wrap="wrap">
                <Button
                  component={Link}
                  to={APP_ROUTES.HOME}
                  size="xs"
                  style={{ backgroundColor: accent, color: "#ffffff" }}
                >
                  {t.backToPortal}
                </Button>
                <Button component={Link} to={APP_ROUTES.PUBLIC_BLOG} variant="default" size="xs">
                  {t.viewAllBlogBtn}
                </Button>
              </Group>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
}
