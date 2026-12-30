import { useMemo } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Code,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { Link } from "react-router";
import { ArrowRight, BookOpen, Check, Cloud, Lock, SearchCheck } from "lucide-react";
import { APP_ROUTES, MODULE_KEYS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { HomepageBlock, PortalBundle } from "~/core/schemas";
import { formatMoney, resolveBlogCoverImage } from "~/core/tenant/tenantHost";
import { StatusBadge } from "~/core/ui/StatusBadge";

interface StorefrontEditorialSectionProps {
  bundle: PortalBundle;
  modules: Set<string>;
  editorial: HomepageBlock | undefined;
  accent: string;
  unlockedLookup: Record<string, Record<string, unknown>>;
  lookupBusy: string;
  onUnlockLookup: (recordCode: string) => void;
}

export function StorefrontEditorialSection({
  bundle,
  modules,
  editorial,
  accent,
  unlockedLookup,
  lookupBusy,
  onUnlockLookup,
}: StorefrontEditorialSectionProps) {
  const { t } = useLocale();
  const ui = bundle.ui_config;

  const lookupLimit = Math.max(1, ui.home_lookup_limit || 3);
  const blogLimit = Math.max(1, ui.home_blog_limit || 3);

  const previewLookups = useMemo(
    () => bundle.lookup_records.slice(0, lookupLimit),
    [bundle.lookup_records, lookupLimit]
  );
  const previewPosts = useMemo(
    () => bundle.blog_posts.slice(0, blogLimit),
    [bundle.blog_posts, blogLimit]
  );

  const totalLookups = bundle.total_lookup_records ?? bundle.lookup_records.length;
  const totalPosts = bundle.total_blog_posts ?? bundle.blog_posts.length;

  return (
    <>
      {modules.has(MODULE_KEYS.LOOKUP) && previewLookups.length > 0 && (
        <Stack component="section" id="lookup" gap="md">
          <Group justify="space-between" align="flex-end" gap="sm" wrap="wrap">
            <Group gap="xs" wrap="nowrap">
              <SearchCheck
                className="h-5 w-5 shrink-0"
                style={{ color: accent }}
                aria-hidden="true"
              />
              <div>
                <Title order={2} size="h3">
                  {t.lookupPublicTitle}
                </Title>
                <Text size="xs" c="dimmed">
                  {t.lookupPublicSubtitle}
                </Text>
              </div>
            </Group>
            <Button
              component={Link}
              to={APP_ROUTES.PUBLIC_LOOKUP}
              variant="default"
              size="xs"
              data-testid="view-all-lookup-link"
              rightSection={<ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            >
              {t.viewAllLookupBtn} ({totalLookups})
            </Button>
          </Group>

          <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="md">
            {previewLookups.map((rec) => {
              const unlocked = unlockedLookup[rec.record_code];
              return (
                <Card key={rec.record_code} withBorder radius="md" padding="md">
                  <Stack justify="space-between" gap="sm" h="100%">
                    <Stack gap={6}>
                      <Group justify="space-between" gap="xs" wrap="wrap">
                        <Text size="xs" fw={600} ff="monospace" c="teal">
                          {rec.record_code}
                        </Text>
                        <Group gap={4} wrap="nowrap">
                          <Badge variant="light" color="gray" size="xs" ff="monospace">
                            {rec.category}
                          </Badge>
                          <StatusBadge value={rec.status_badge} size="xs" />
                        </Group>
                      </Group>
                      <Title order={3} size="h5">
                        {rec.subject_name}
                      </Title>
                      <Text size="xs" c="dimmed">
                        {rec.summary}
                      </Text>
                    </Stack>

                    {unlocked ? (
                      <Alert color="teal" variant="light" p="xs" title={t.lookupUnlockedBadge}>
                        <Code block>{JSON.stringify(unlocked, null, 2)}</Code>
                      </Alert>
                    ) : (
                      <div>
                        <Divider mb="sm" />
                        <Group justify="space-between" gap="xs" wrap="wrap">
                          <Group gap={4} wrap="nowrap">
                            <Lock
                              className="h-3.5 w-3.5"
                              style={{ color: "var(--mantine-color-dimmed)" }}
                              aria-hidden="true"
                            />
                            <Text size="xs" fw={600} ff="monospace">
                              {formatMoney(rec.query_fee_cents)}
                            </Text>
                          </Group>
                          <Button
                            type="button"
                            size="xs"
                            onClick={() => onUnlockLookup(rec.record_code)}
                            loading={lookupBusy === rec.record_code}
                            style={{ backgroundColor: accent, color: "#ffffff" }}
                          >
                            {t.lookupUnlockBtn}
                          </Button>
                        </Group>
                      </div>
                    )}
                  </Stack>
                </Card>
              );
            })}
          </SimpleGrid>
        </Stack>
      )}

      {modules.has(MODULE_KEYS.BLOG) && previewPosts.length > 0 && (
        <Stack component="section" id="blog" gap="md">
          <Group justify="space-between" align="flex-end" gap="sm" wrap="wrap">
            <Group gap="xs" wrap="nowrap">
              <BookOpen className="h-5 w-5 shrink-0" style={{ color: accent }} aria-hidden="true" />
              <div>
                <Title order={2} size="h3">
                  {t.blogPublicTitle}
                </Title>
                <Text size="xs" c="dimmed">
                  {t.blogPublicSubtitle}
                </Text>
              </div>
            </Group>
            <Button
              component={Link}
              to={APP_ROUTES.PUBLIC_BLOG}
              variant="default"
              size="xs"
              data-testid="view-all-blog-link"
              rightSection={<ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            >
              {t.viewAllBlogBtn} ({totalPosts})
            </Button>
          </Group>

          <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="md">
            {previewPosts.map((post) => {
              const coverImg = resolveBlogCoverImage(
                post.cover_image_url,
                post.slug,
                bundle.company.industry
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
                      </Text>
                      <Title order={3} size="h5" lh={1.35}>
                        <Link to={postHref} className="hover:underline">
                          {post.title}
                        </Link>
                      </Title>
                      <Text size="xs" c="dimmed" lineClamp={2} lh={1.5}>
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
        </Stack>
      )}

      {editorial && (
        <Paper
          component="section"
          id="story"
          withBorder
          radius="lg"
          p={{ base: "lg", sm: "xl" }}
          style={{ borderLeft: `4px solid ${accent}` }}
        >
          <Group justify="space-between" align="center" gap="md" wrap="wrap">
            <Stack gap={6} maw={640}>
              <Title order={3} size="h4">
                {editorial.title}
              </Title>
              <Text size="sm" c="dimmed">
                {editorial.subtitle}
              </Text>
            </Stack>
            <Paper withBorder radius="md" px="md" py="xs">
              <Group gap="xs" wrap="nowrap">
                <Cloud className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                <Text size="xs" ff="monospace" fw={600}>
                  {bundle.company.slug}
                </Text>
              </Group>
              <Group gap="xs" wrap="nowrap" mt={4}>
                <Check className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                <Text size="xs" ff="monospace" c="dimmed">
                  cloud={bundle.cloud_provider} · SSR SEO
                </Text>
              </Group>
            </Paper>
          </Group>
        </Paper>
      )}
    </>
  );
}
