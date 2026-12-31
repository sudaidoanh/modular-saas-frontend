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

export function adminAuditTracePath(requestId: string): string {
  return `/admin/audit?request_id=${encodeURIComponent(requestId)}`;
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

export const CURATED_LOGOS = {
  LOGO_KURO: "/images/logo-kuro.svg",
  LOGO_VOLT: "/images/logo-volt.svg",
} as const;

export const LOGO_IMAGE_PRESETS = [
  { label: "Kuro Brand Mark", url: CURATED_LOGOS.LOGO_KURO },
  { label: "Volt Brand Mark", url: CURATED_LOGOS.LOGO_VOLT },
] as const;

export const PAGINATION_LIMITS = {
  MAX_PAGE: 200,
  MAX_PAGE_SIZE: 200,
  DEFAULT_PAGE_SIZE: 20,
  PAGE_SIZE_OPTIONS: [10, 20, 50, 100, 200],
  PUBLIC_CATALOG_PAGE_SIZES: [12, 24, 50, 100, 200],
} as const;

export const CURATED_IMAGES = {
  PRODUCT_COAT: "/images/product-coat.svg",
  PRODUCT_TOTE: "/images/product-tote.svg",
  PRODUCT_KEYBOARD: "/images/product-keyboard.svg",
  PRODUCT_DAC: "/images/product-dac.svg",
  BLOG_RETAIL: "/images/blog-retail.svg",
  BLOG_HARDWARE: "/images/blog-hardware.svg",
} as const;

export const CUSTOM_PAGE_SECTION_TYPES = [
  "hero",
  "rich_text",
  "cards",
  "cta_banner",
  "branches",
  "products",
] as const;

export const RESERVED_PAGE_SLUGS = new Set([
  "admin",
  "api",
  "platform",
  "www",
  "catalog",
  "blog",
  "lookup",
  "login",
  "logout",
  "my-portal",
  "cart",
  "checkout",
  "pages",
  "products",
  "sitemap",
  "robots",
]);

export const LOCALE_COOKIE_NAME = "modular_saas_locale" as const;

export const KANBAN_TASK_STATUSES = [
  "backlog",
  "todo",
  "in_progress",
  "in_review",
  "done",
  "blocked",
] as const;

export const KANBAN_TASK_STATUS_LABEL_KEY = {
  backlog: "kanbanStatusBacklog",
  todo: "kanbanStatusTodo",
  in_progress: "kanbanStatusInProgress",
  in_review: "kanbanStatusInReview",
  done: "kanbanStatusDone",
  blocked: "kanbanStatusBlocked",
} as const;

export const KANBAN_STATUS_DOT_COLOR: Record<string, string> = {
  backlog: "#78716c",
  todo: "#64748b",
  in_progress: "#2563eb",
  in_review: "#d97706",
  done: "#0d9488",
  blocked: "#dc2626",
};

export const SUPPORT_STATUS_DOT_COLOR: Record<string, string> = {
  new: "#2563eb",
  triaging: "#d97706",
  investigating: "#ea580c",
  waiting_tenant: "#ca8a04",
  resolved: "#0d9488",
  closed: "#64748b",
};
