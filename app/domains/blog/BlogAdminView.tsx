import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Alert, Badge, Button, Group, Paper, Stack, Table, Text, Title } from "@mantine/core";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { blogApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  CRUD_ROUTES,
  CURATED_IMAGES,
  PAGINATION,
  PAGINATION_LIMITS,
  PERMISSIONS,
  adminBlogDetailPath,
  adminBlogEditPath,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BlogPost } from "~/core/schemas";
import { resolveAssetUrl } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { StatusBadge } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BlogAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.BLOG_WRITE);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [totalPosts, setTotalPosts] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    const res = await blogApi.listAdminPaginated(token, { page, pageSize });
    setPosts(res.items);
    setTotalPosts(res.total);
  }, [token, page, pageSize]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError("");
    try {
      await blogApi.deletePost(token, deleteTarget.id);
      setDeleteTarget(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete article");
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
        <div>
          <Title order={1} size="h2">
            {t.blogAdminTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.blogAdminSubtitle}
          </Text>
        </div>
        {canWrite && (
          <Button
            component={Link}
            to={CRUD_ROUTES.ADMIN_BLOG_NEW}
            data-testid="new-post-link"
            size="xs"
            leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.newPostBtn}
          </Button>
        )}
      </Group>

      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}

      <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
        <Table.ScrollContainer minWidth={780}>
          <Table highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colCover}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colTitle}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colSlug}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colStatus}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colVersion}</Table.Th>
                <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                  {t.colActions}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {posts.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={6} py="xl">
                    <Text size="xs" c="dimmed" ta="center">
                      —
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                posts.map((post) => {
                  const isBusy = busyId === post.id;
                  const coverSrc =
                    resolveAssetUrl(post.cover_image_url) ?? CURATED_IMAGES.BLOG_RETAIL;

                  return (
                    <Table.Tr key={post.id} data-testid={`blog-row-${post.id}`}>
                      <Table.Td>
                        <img
                          src={coverSrc}
                          alt={post.title}
                          width={48}
                          height={32}
                          className="h-8 w-12 rounded object-cover"
                          style={{ border: "1px solid var(--mantine-color-default-border)" }}
                        />
                      </Table.Td>
                      <Table.Td>
                        <Text fw={600} size="xs">
                          {post.title}
                        </Text>
                        <Text size="11px" c="dimmed">
                          {post.author_name}
                        </Text>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Text ff="monospace" size="xs" c="dimmed">
                          /{post.slug}
                        </Text>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <span data-testid={`blog-status-${post.id}`}>
                          <StatusBadge
                            value={post.is_published ? "published" : "draft"}
                            size="xs"
                          />
                        </span>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Badge
                          data-testid={`blog-version-${post.id}`}
                          variant="light"
                          color="teal"
                          radius="sm"
                          size="xs"
                          ff="monospace"
                        >
                          v{post.version_lock}
                        </Badge>
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                        <Group gap={6} justify="flex-end" wrap="nowrap">
                          <Button
                            component={Link}
                            to={adminBlogDetailPath(post.id)}
                            data-testid={`view-post-${post.id}`}
                            variant="default"
                            size="compact-xs"
                            leftSection={<Eye className="h-3 w-3" aria-hidden="true" />}
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {t.viewDetail}
                          </Button>
                          {canWrite && (
                            <>
                              <Button
                                component={Link}
                                to={adminBlogEditPath(post.id)}
                                data-testid={`edit-post-${post.id}`}
                                variant="default"
                                size="compact-xs"
                                leftSection={<Pencil className="h-3 w-3" aria-hidden="true" />}
                                style={{ whiteSpace: "nowrap" }}
                              >
                                {t.editRecord}
                              </Button>
                              <Button
                                type="button"
                                data-testid={`delete-post-${post.id}`}
                                aria-label={`Delete article ${post.title}`}
                                variant="light"
                                color="red"
                                size="compact-xs"
                                disabled={isBusy}
                                loading={isBusy}
                                leftSection={<Trash2 className="h-3 w-3" aria-hidden="true" />}
                                style={{ whiteSpace: "nowrap" }}
                                onClick={() => setDeleteTarget(post)}
                              >
                                {t.actionDelete}
                              </Button>
                            </>
                          )}
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  );
                })
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={totalPosts}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      <ConfirmDangerModal
        open={deleteTarget !== null}
        variant="danger"
        title={t.dangerDeleteTitle}
        description={
          deleteTarget
            ? `${deleteTarget.title} (/${deleteTarget.slug}) — ${t.dangerDeleteDesc}`
            : ""
        }
        confirmLabel={t.actionDelete}
        loading={busyId !== null}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Stack>
  );
}
