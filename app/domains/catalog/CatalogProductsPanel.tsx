import { Link } from "react-router";
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Paper,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Eye, Pencil, Search, Trash2 } from "lucide-react";
import {
  CURATED_IMAGES,
  PAGINATION_LIMITS,
  adminCatalogDetailPath,
  adminCatalogEditPath,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Product } from "~/core/schemas";
import { formatMoney, resolveAssetUrl } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";

interface CatalogProductsPanelProps {
  products: Product[];
  totalProducts: number;
  searchQuery: string;
  page: number;
  pageSize: number;
  canWrite: boolean;
  hasToken: boolean;
  onSearchChange: (value: string) => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  onRequestDeleteProduct: (product: Product) => void;
}

export function CatalogProductsPanel({
  products,
  totalProducts,
  searchQuery,
  page,
  pageSize,
  canWrite,
  hasToken,
  onSearchChange,
  onPageChange,
  onPageSizeChange,
  onRequestDeleteProduct,
}: CatalogProductsPanelProps) {
  const { t } = useLocale();

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Title order={2} size="sm">
            {t.productsHeading} ({totalProducts})
          </Title>
          <TextInput
            type="search"
            size="xs"
            data-testid="catalog-products-search"
            aria-label={t.searchPlaceholder}
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.currentTarget.value)}
            leftSection={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
            w={{ base: "100%", sm: 220 }}
          />
        </Group>

        <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
          <Table.ScrollContainer minWidth={680}>
            <Table striped highlightOnHover verticalSpacing="xs" fz="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t.colProduct}</Table.Th>
                  <Table.Th>{t.colCategory}</Table.Th>
                  <Table.Th>{t.colPrice}</Table.Th>
                  <Table.Th>{t.colStock}</Table.Th>
                  <Table.Th>{t.colVersion}</Table.Th>
                  <Table.Th ta="right">{t.colActions}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {products.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={6} ta="center" py="lg">
                      <Text size="xs" c="dimmed">
                        {t.catalogEmptyFilter}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  products.map((product) => (
                    <Table.Tr key={product.id} data-testid={`product-row-${product.id}`}>
                      <Table.Td>
                        <Group gap="sm" wrap="nowrap">
                          <img
                            src={resolveAssetUrl(product.image_url) ?? CURATED_IMAGES.PRODUCT_COAT}
                            alt={product.name}
                            className="h-10 w-10 shrink-0 rounded-md object-cover"
                            style={{ border: "1px solid var(--mantine-color-default-border)" }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <Text size="xs" fw={600} truncate>
                              {product.name}
                            </Text>
                            <Group gap={6} wrap="wrap" mt={2}>
                              <Text
                                size="11px"
                                ff="monospace"
                                c="dimmed"
                                style={{ whiteSpace: "nowrap" }}
                              >
                                {product.sku}
                              </Text>
                              {product.branch_name && (
                                <Badge variant="light" color="gray" size="xs" ff="monospace">
                                  {product.branch_name}
                                </Badge>
                              )}
                            </Group>
                          </div>
                        </Group>
                      </Table.Td>
                      <Table.Td c="dimmed">{product.category_name || "—"}</Table.Td>
                      <Table.Td fw={600} style={{ whiteSpace: "nowrap" }}>
                        {formatMoney(product.price_cents, product.currency)}
                      </Table.Td>
                      <Table.Td ff="monospace" style={{ whiteSpace: "nowrap" }}>
                        {product.stock_qty}
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Badge variant="light" color="gray" size="xs" ff="monospace">
                          v{product.version_lock}
                        </Badge>
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                        <Group gap={6} justify="flex-end" wrap="nowrap">
                          <Button
                            component={Link}
                            to={adminCatalogDetailPath(product.id)}
                            data-testid={`view-product-${product.id}`}
                            variant="default"
                            size="compact-xs"
                            leftSection={<Eye className="h-3 w-3" aria-hidden="true" />}
                          >
                            {t.viewDetail}
                          </Button>
                          {canWrite && hasToken && (
                            <>
                              <Button
                                component={Link}
                                to={adminCatalogEditPath(product.id)}
                                data-testid={`edit-product-${product.id}`}
                                variant="default"
                                size="compact-xs"
                                leftSection={<Pencil className="h-3 w-3" aria-hidden="true" />}
                              >
                                {t.actionEdit}
                              </Button>
                              <ActionIcon
                                type="button"
                                variant="light"
                                color="red"
                                size="sm"
                                aria-label={`Delete product ${product.name}`}
                                data-testid={`delete-product-${product.id}`}
                                onClick={() => onRequestDeleteProduct(product)}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </ActionIcon>
                            </>
                          )}
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))
                )}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>

        <PaginationBar
          page={page}
          pageSize={pageSize}
          total={totalProducts}
          maxPage={PAGINATION_LIMITS.MAX_PAGE}
          pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </Stack>
    </Paper>
  );
}
