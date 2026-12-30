import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Card,
  Container,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Link } from "react-router";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { blogApi, portalApi } from "~/core/api/domainApis";
import {
  APP_ROUTES,
  MODULE_KEYS,
  PAGINATION,
  PAGINATION_LIMITS,
  SEO_DEFAULTS,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BlogPost, PortalBundle } from "~/core/schemas";
import { resolveBlogCoverImage } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { formatLocalizedDateTime } from "~/core/ui/StatusBadge";
import { TenantPublicShell } from "./TenantPublicShell";

export interface PublicBlogListViewProps {
  initialPortal: PortalBundle | null;
  initialPosts: BlogPost[];
  initialTotal: number;
  initialQuery?: string;
  initialPage?: number;
  initialPageSize?: number;
}

export function PublicBlogListView({
  initialPortal,
  initialPosts,
  initialTotal,
  initialQuery = "",
  initialPage = 1,
  initialPageSize = PAGINATION.STOREFRONT_BLOG_PAGE_SIZE,
}: PublicBlogListViewProps) {
  const { locale, t } = useLocale();
  const [portal, setPortal] = useState<PortalBundle | null>(initialPortal);
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts);
  const [total, setTotal] = useState<number>(initialTotal);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [page, setPage] = useState<number>(initialPage);
  const [pageSize, setPageSize] = useState<number>(initialPageSize);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const companySlug = portal?.company.slug || initialPortal?.company.slug;
  const mountedRef = useRef(false);
  const loadedLocaleRef = useRef<string>(locale);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!companySlug) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    blogApi
      .listPublicPaginated(companySlug, {
        q: searchQuery.trim() || undefined,
        lang: locale,
        page,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setPosts(res.items);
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
  }, [companySlug, searchQuery, locale, page, pageSize]);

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
        // Keep existing portal shell if background refresh fails
      });
    return () => {
      cancelled = true;
    };
  }, [locale, companySlug]);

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
  const hasCommerce = portal.company.enabled_modules.includes(MODULE_KEYS.COMMERCE);

  return (
    <TenantPublicShell
      portal={portal}
      activePath={APP_ROUTES.PUBLIC_BLOG}
      pageTitle={t.publicBlogTitle}
      showCartButton={hasCommerce}
    >
      <Stack component="section" gap="md">
        <Group justify="space-between" align="flex-end" gap="md" wrap="wrap">
          <Group gap="xs" wrap="nowrap">
            <BookOpen className="h-5 w-5 shrink-0" style={{ color: accent }} aria-hidden="true" />
            <div>
              <Title order={1} size="h2">
                {t.publicBlogTitle}
              </Title>
              <Text size="xs" c="dimmed" mt={2}>
                {t.publicBlogSubtitle}
              </Text>
            </div>
          </Group>

          <TextInput
            type="search"
            size="sm"
            miw={{ base: "100%", sm: 280 }}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.currentTarget.value);
              setPage(1);
            }}
            placeholder={t.publicBlogSearchPlaceholder}
            aria-label={t.publicBlogSearchPlaceholder}
            leftSection={<Search className="h-4 w-4" aria-hidden="true" />}
          />
        </Group>

        {error && (
          <Alert color="red" variant="light" radius="md">
            <Text size="xs">{error}</Text>
          </Alert>
        )}

        {posts.length === 0 ? (
          <Paper withBorder radius="md" p="xl" ta="center">
            <Text size="sm" c="dimmed">
              {loading ? t.loadingRecord : t.publicBlogEmpty}
            </Text>
          </Paper>
        ) : (
          <SimpleGrid
            cols={{ base: 1, md: 2, xl: 3 }}
            spacing="md"
            style={loading ? { opacity: 0.7 } : undefined}
          >
            {posts.map((post) => {
              const coverImg = resolveBlogCoverImage(
                post.cover_image_url,
                post.slug,
                portal.company.industry
              );
              const postHref = `${APP_ROUTES.BLOG_BASE}/${encodeURIComponent(post.slug)}`;
              return (
                <Card
                  key={post.id}
                  component="article"
                  withBorder
                  radius="md"
                  padding="md"
                  className="group flex min-w-0 flex-col justify-between"
                >
                  <Card.Section
                    style={{ borderBottom: "1px solid var(--mantine-color-default-border)" }}
                    className="overflow-hidden"
                  >
                    <Link to={postHref} className="block overflow-hidden">
                      <img
                        src={coverImg}
                        alt={post.title}
                        className="aspect-video w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                        loading="lazy"
                      />
                    </Link>
                  </Card.Section>

                  <Stack justify="space-between" gap="sm" mt="sm" className="flex-1">
                    <Stack gap={6}>
                      <Text size="xs" ff="monospace" c="dimmed" truncate>
                        /{post.slug} · {post.author_name}
                        {post.published_at
                          ? ` · ${formatLocalizedDateTime(post.published_at, locale, false)}`
                          : ""}
                      </Text>
                      <Title order={2} size="h5" lh={1.35}>
                        <Link to={postHref} className="hover:underline">
                          {post.title}
                        </Link>
                      </Title>
                      <Text size="xs" c="dimmed" lineClamp={3} lh={1.55}>
                        {post.excerpt}
                      </Text>
                    </Stack>

                    <div>
                      <Divider mb="sm" />
                      <Link
                        to={postHref}
                        className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                        style={{ color: accent }}
                      >
                        {t.readArticleBtn}
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </Stack>
                </Card>
              );
            })}
          </SimpleGrid>
        )}

        <PaginationBar
          page={page}
          pageSize={pageSize}
          total={total}
          maxPage={PAGINATION_LIMITS.MAX_PAGE}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </Stack>
    </TenantPublicShell>
  );
}
