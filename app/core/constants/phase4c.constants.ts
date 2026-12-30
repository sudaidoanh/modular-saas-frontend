export const PHASE4C_ROUTES = {
  ADMIN_MAINTENANCE: "/admin/maintenance",
  ADMIN_MESSAGES: "/admin/messages",
} as const;

export const PHASE4C_PERMISSIONS = {
  MAINTENANCE_MANAGE: "maintenance:manage",
  MAINTENANCE_TRACE: "maintenance:trace",
} as const;

export const PHASE4C_ROLES = {
  MAINTENANCE_TECH: "maintenance_tech",
} as const;

export const PHASE4C_ENDPOINTS = {
  ADMIN_MAINT_TECHNICIANS: "/api/admin/maintenance/technicians",
  ADMIN_MAINT_REQUESTS: "/api/admin/maintenance/requests",
  ADMIN_MAINT_TRACE: "/api/admin/maintenance/trace",
  ADMIN_MESSAGES_CONTACTS: "/api/admin/messages/contacts",
  ADMIN_MESSAGES: "/api/admin/messages",
  ADMIN_SUPPORT_TICKETS: "/api/admin/support/tickets",
  PLATFORM_MESSAGES_CONTACTS: "/api/platform/messages/contacts",
  PLATFORM_MESSAGES: "/api/platform/messages",
  PLATFORM_SUPPORT_TICKETS: "/api/platform/support/tickets",
  PLATFORM_SUPPORT_KANBAN: "/api/platform/support/kanban",
} as const;

export const PHASE4C_ROOMS = {
  TENANT_GENERAL: "general",
  PLATFORM_OPS_GENERAL: "ops-general",
} as const;

export const PHASE4C_DEFAULTS = {
  TECH_TTL_DAYS: 3,
  MIN_TECH_TTL_DAYS: 1,
  MAX_TECH_TTL_DAYS: 30,
  REQUEST_DURATION_HOURS: 24,
  TRACE_LIMIT: 50,
} as const;

export const TRACEABLE_MODULES = [
  "commerce",
  "inventory",
  "accounting",
  "hrm",
  "lookup",
  "blog",
  "async_jobs",
  "audit",
] as const;

export const SUPPORT_TICKET_MODULES = ["general", ...TRACEABLE_MODULES] as const;

export const TICKET_STATUSES = [
  "new",
  "triaging",
  "investigating",
  "waiting_tenant",
  "resolved",
  "closed",
] as const;

export const TICKET_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export const TICKET_CATEGORIES = [
  "bug",
  "investigation",
  "billing",
  "module_help",
  "security",
] as const;

export const PLATFORM_EXTRA_DEMO_ACCOUNTS = [
  {
    email: "ops@nexus.dev",
    roleKey: "rolePlatformOps",
    scopeKey: "scopePlatformOps",
  },
] as const;

export const TICKET_STATUS_LABEL_KEY = {
  new: "ticketStatusNew",
  triaging: "ticketStatusTriaging",
  investigating: "ticketStatusInvestigating",
  waiting_tenant: "ticketStatusWaitingTenant",
  resolved: "ticketStatusResolved",
  closed: "ticketStatusClosed",
} as const;

export const TICKET_PRIORITY_LABEL_KEY = {
  low: "ticketPriorityLow",
  medium: "ticketPriorityMedium",
  high: "ticketPriorityHigh",
  urgent: "ticketPriorityUrgent",
} as const;

export const TICKET_CATEGORY_LABEL_KEY = {
  bug: "ticketCategoryBug",
  investigation: "ticketCategoryInvestigation",
  billing: "ticketCategoryBilling",
  module_help: "ticketCategoryModuleHelp",
  security: "ticketCategorySecurity",
} as const;

export const TICKET_PRIORITY_BADGE: Record<string, string> = {
  low: "bg-stone-100 text-stone-700",
  medium: "bg-sky-50 text-sky-800",
  high: "bg-amber-50 text-amber-800",
  urgent: "bg-red-50 text-red-700",
};
