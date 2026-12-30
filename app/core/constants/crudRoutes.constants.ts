export const CRUD_ROUTES = {
  ADMIN_CATALOG_NEW: "/admin/catalog/new",
  ADMIN_CATALOG_CATEGORY_NEW: "/admin/catalog/categories/new",
  ADMIN_INVENTORY_TRANSFER: "/admin/inventory/transfer",
  ADMIN_BRANCH_NEW: "/admin/branches/new",
  ADMIN_TEAM_INVITE: "/admin/team/invite",
  ADMIN_HRM_NEW: "/admin/hrm/new",
  ADMIN_BLOG_NEW: "/admin/blog/new",
  ADMIN_LOOKUP_NEW: "/admin/lookup/new",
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

export function adminTeamMemberEditPath(memberId: string): string {
  return `/admin/team/${encodeURIComponent(memberId)}/edit`;
}

export function adminHrmDetailPath(id: string): string {
  return `/admin/hrm/${encodeURIComponent(id)}`;
}

export function adminHrmEditPath(id: string): string {
  return `/admin/hrm/${encodeURIComponent(id)}/edit`;
}

export function adminBlogDetailPath(id: string): string {
  return `/admin/blog/${encodeURIComponent(id)}`;
}

export function adminBlogEditPath(id: string): string {
  return `/admin/blog/${encodeURIComponent(id)}/edit`;
}

export function adminLookupDetailPath(id: string): string {
  return `/admin/lookup/${encodeURIComponent(id)}`;
}

export function adminLookupEditPath(id: string): string {
  return `/admin/lookup/${encodeURIComponent(id)}/edit`;
}

export const PRODUCT_IMAGE_PRESETS = [
  { label: "Atelier Coat", url: "/images/product-coat.svg" },
  { label: "Canvas Tote", url: "/images/product-tote.svg" },
  { label: "Mechanical Keyboard", url: "/images/product-keyboard.svg" },
  { label: "Studio DAC", url: "/images/product-dac.svg" },
] as const;

export const BLOG_IMAGE_PRESETS = [
  { label: "Retail Insights", url: "/images/blog-retail.svg" },
  { label: "Hardware Craft", url: "/images/blog-hardware.svg" },
] as const;
