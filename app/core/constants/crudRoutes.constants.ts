export const CRUD_ROUTES = {
  ADMIN_CATALOG_NEW: "/admin/catalog/new",
  ADMIN_CATALOG_CATEGORY_NEW: "/admin/catalog/categories/new",
  ADMIN_INVENTORY_TRANSFER: "/admin/inventory/transfer",
  ADMIN_BRANCH_NEW: "/admin/branches/new",
} as const;

export function adminCatalogDetailPath(id: string): string {
  return `/admin/catalog/${encodeURIComponent(id)}`;
}

export function adminCatalogEditPath(id: string): string {
  return `/admin/catalog/${encodeURIComponent(id)}/edit`;
}

export function adminCatalogCategoryEditPath(id: string): string {
  return `/admin/catalog/categories/${encodeURIComponent(id)}/edit`;
}

export function adminOrderDetailPath(id: string): string {
  return `/admin/orders/${encodeURIComponent(id)}`;
}

export function adminInventoryAdjustPath(productId: string, branchId?: string): string {
  const base = `/admin/inventory/${encodeURIComponent(productId)}/adjust`;
  return branchId ? `${base}?branch_id=${encodeURIComponent(branchId)}` : base;
}

export function adminBranchDetailPath(id: string): string {
  return `/admin/branches/${encodeURIComponent(id)}`;
}

export function adminBranchEditPath(id: string): string {
  return `/admin/branches/${encodeURIComponent(id)}/edit`;
}

export const PRODUCT_IMAGE_PRESETS = [
  { label: "Atelier Coat", url: "/images/product-coat.svg" },
  { label: "Canvas Tote", url: "/images/product-tote.svg" },
  { label: "Mechanical Keyboard", url: "/images/product-keyboard.svg" },
  { label: "Studio DAC", url: "/images/product-dac.svg" },
] as const;
