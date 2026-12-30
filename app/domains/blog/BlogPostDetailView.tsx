import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Code,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { ArrowLeft, BookOpen, Pencil, Trash2 } from "lucide-react";
import { blogApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, CURATED_IMAGES, PERMISSIONS, adminBlogEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BlogPost } from "~/core/schemas";
import { resolveAssetUrl } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StatusBadge } from "~/core/ui/StatusBadge";
import { TranslationsPreviewCard } from "~/core/ui/TranslationsPreviewCard";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BlogPostDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.BLOG_WRITE);

  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadPost = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setPost(await blogApi.getPostById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load blog post");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadPost();
  }, [loadPost]);

  async function confirmDelete() {
    if (!token || !post) return;
    setDeleting(true);
    setError("");
    try {
      await blogApi.deletePost(token, post.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_BLOG);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete blog post");
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Stack gap="lg" maw={768} mx="auto">
      <Group justify="space-between" align="center" gap="sm" wrap="wrap">
        <Button
          component={Link}
          to={APP_ROUTES.ADMIN_BLOG}
          variant="subtle"
          color="gray"
          size="xs"
          leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t.backToList}
        </Button>

        {post && canWrite && (
          <Group gap="xs" wrap="nowrap">
            <Button
              component={Link}
              to={adminBlogEditPath(post.id)}
              data-testid="detail-edit-post"
              variant="default"
              size="xs"
              leftSection={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.editRecord}
            </Button>
            <Button
              type="button"
              data-testid="detail-delete-post"
              variant="light"
              color="red"
              size="xs"
              leftSection={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => setConfirmOpen(true)}
            >
              {t.actionDelete}
            </Button>
          </Group>
        )}
      </Group>

      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}

      {loading ? (
        <Paper withBorder radius="md" p="xl">
          <Text size="xs" c="dimmed" ta="center">
            {t.loadingRecord}
          </Text>
        </Paper>
      ) : !post ? (
        <Paper withBorder radius="md" p="xl">
          <Text size="xs" c="dimmed" ta="center">
            {t.recordNotFound}
          </Text>
        </Paper>
      ) : (
        <Paper withBorder radius="md" p="lg" component="article">
          <Stack gap="md">
            <Paper withBorder radius="md" className="aspect-video overflow-hidden">
              <img
                src={resolveAssetUrl(post.cover_image_url) ?? CURATED_IMAGES.BLOG_RETAIL}
                alt={post.translations?.[locale]?.title?.trim() || post.title}
                data-testid="blog-detail-cover"
                className="h-full w-full object-cover"
              />
            </Paper>

            <Group gap="xs" wrap="wrap">
              <Badge variant="light" color="gray" radius="sm" ff="monospace">
                /{post.slug}
              </Badge>
              <Badge
                data-testid="blog-detail-version"
                variant="light"
                color="teal"
                radius="sm"
                ff="monospace"
              >
                {t.versionLockLabel}: v{post.version_lock}
              </Badge>
              <StatusBadge value={post.is_published ? "published" : "draft"} size="sm" />
              <Text size="xs" c="dimmed">
                {post.author_name}
              </Text>
            </Group>

            <Group gap="xs" wrap="nowrap">
              <BookOpen className="h-6 w-6 shrink-0 text-teal-600" aria-hidden="true" />
              <Title order={1} size="h2">
                {post.translations?.[locale]?.title?.trim() || post.title}
              </Title>
            </Group>

            <Text size="sm" lh={1.6}>
              {post.translations?.[locale]?.excerpt?.trim() || post.excerpt}
            </Text>

            <Paper withBorder radius="md" p="md">
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm" component="dl" m={0}>
                <div>
                  <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                    {t.fieldSeoTitle}
                  </Text>
                  <Text component="dd" size="xs" fw={500} m={0} mt={4}>
                    {post.translations?.[locale]?.seo_title?.trim() || post.seo_title}
                  </Text>
                </div>
                <div>
                  <Text component="dt" size="11px" fw={600} tt="uppercase" c="dimmed">
                    {t.fieldSeoDescription}
                  </Text>
                  <Text component="dd" size="xs" c="dimmed" m={0} mt={4}>
                    {post.translations?.[locale]?.seo_description?.trim() || post.seo_description}
                  </Text>
                </div>
              </SimpleGrid>
            </Paper>

            <Stack gap={6}>
              <Text size="xs" fw={600} tt="uppercase" c="dimmed">
                {t.fieldContentMarkdown}
              </Text>
              <Code block fz="xs" style={{ whiteSpace: "pre-wrap" }}>
                {post.translations?.[locale]?.content_md?.trim() || post.content_md}
              </Code>
            </Stack>

            <TranslationsPreviewCard
              translations={post.translations}
              fields={[
                { key: "title", label: t.colTitle },
                { key: "excerpt", label: t.fieldExcerpt },
                { key: "content_md", label: t.fieldContentMarkdown },
                { key: "seo_title", label: t.seoTitleLabel },
                { key: "seo_description", label: t.seoDescLabel },
              ]}
            />
          </Stack>
        </Paper>
      )}

      <ConfirmDangerModal
        open={confirmOpen}
        variant="danger"
        title={t.dangerDeleteTitle}
        description={post ? `${post.title} (/${post.slug}) — ${t.dangerDeleteDesc}` : ""}
        confirmLabel={t.actionDelete}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </Stack>
  );
}
