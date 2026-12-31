import { Badge, type MantineColor } from "@mantine/core";
import dayjs from "dayjs";
import "dayjs/locale/en";
import "dayjs/locale/vi";
import { useLocale } from "../i18n/LocaleContext";
import type { Locale, TranslationDictionary } from "../i18n/types";

export type StatusBadgeKind = "status" | "role" | "plan" | "accountType";

export interface StatusBadgeProps {
  value: string;
  kind?: StatusBadgeKind;
  size?: "xs" | "sm" | "md";
  className?: string;
}

const ENUM_KEY_MAP: Record<string, keyof TranslationDictionary> = {
  platform_admin: "rolePlatformAdmin",
  platform_ops: "rolePlatformOps",
  company_owner: "roleCompanyOwner",
  branch_manager: "roleBranchManager",
  accountant: "roleAccountant",
  seller: "roleSeller",
  customer_service: "roleCustomerService",
  maintenance_tech: "roleMaintenanceTech",
  active: "statusActive",
  inactive: "statusInactive",
  archived: "statusArchived",
  suspended: "statusSuspended",
  paid: "statusPaid",
  unpaid: "statusUnpaid",
  pending_payment: "statusPendingPayment",
  partially_refunded: "statusPartiallyRefunded",
  refunded: "statusRefunded",
  completed: "statusCompleted",
  pending: "statusPending",
  processing: "statusProcessing",
  sent: "statusSent",
  failed: "statusFailed",
  dead_lettered: "statusDeadLettered",
  published: "statusPublished",
  draft: "statusDraft",
  verified: "statusVerified",
  overdue: "statusOverdue",
  revoked: "statusRevoked",
  expired: "statusExpired",
  shipped: "statusShipped",
  delivered: "statusDelivered",
  cancelled: "statusCancelled",
  approved: "statusApproved",
  rejected: "statusRejected",
  asset: "accountTypeAsset",
  liability: "accountTypeLiability",
  equity: "accountTypeEquity",
  revenue: "accountTypeRevenue",
  expense: "accountTypeExpense",
  starter: "planStarter",
  growth: "planGrowth",
  enterprise: "planEnterprise",
  sale: "billingAccrualSale",
  refund_reversal: "billingAccrualRefundReversal",
  new: "ticketStatusNew",
  triaging: "ticketStatusTriaging",
  investigating: "ticketStatusInvestigating",
  waiting_tenant: "ticketStatusWaitingTenant",
  resolved: "ticketStatusResolved",
  closed: "ticketStatusClosed",
  backlog: "kanbanStatusBacklog",
  todo: "kanbanStatusTodo",
  in_progress: "kanbanStatusInProgress",
  in_review: "kanbanStatusInReview",
  done: "kanbanStatusDone",
  blocked: "kanbanStatusBlocked",
};

const COLOR_GROUPS: ReadonlyArray<readonly [MantineColor, string]> = [
  [
    "teal",
    "active paid completed sent published verified delivered approved resolved done enterprise sale asset revenue",
  ],
  [
    "yellow",
    "pending pending_payment processing shipped growth triaging waiting_tenant in_review liability",
  ],
  ["orange", "partially_refunded investigating maintenance_tech"],
  [
    "red",
    "failed dead_lettered overdue suspended revoked expired refunded cancelled rejected blocked refund_reversal expense",
  ],
  ["gray", "draft archived unpaid inactive starter closed backlog todo"],
  ["indigo", "platform_admin company_owner equity"],
  ["blue", "platform_ops branch_manager accountant seller customer_service new in_progress"],
];

const COLOR_MAP: Record<string, MantineColor> = {};
for (const [color, rawKeys] of COLOR_GROUPS) {
  for (const key of rawKeys.split(" ")) COLOR_MAP[key] = color;
}

function normalizeEnumKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function toTitleCase(value: string): string {
  return value
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function translateEnum(value: string, t: TranslationDictionary): string {
  const trimmed = value.trim();
  if (!trimmed) return "—";
  const key = ENUM_KEY_MAP[normalizeEnumKey(trimmed)];
  return key ? t[key] : toTitleCase(trimmed);
}

export function formatLocalizedDateTime(
  iso: string | null | undefined,
  locale: Locale,
  withTime = true
): string {
  if (!iso || !iso.trim()) return "—";
  const parsed = dayjs(iso);
  if (!parsed.isValid()) return "—";
  const pattern =
    locale === "vi"
      ? withTime
        ? "DD/MM/YYYY HH:mm"
        : "DD/MM/YYYY"
      : withTime
        ? "MMM D, YYYY, h:mm A"
        : "MMM D, YYYY";
  return parsed.locale(locale).format(pattern);
}

function resolveColor(normalized: string, kind: StatusBadgeKind): MantineColor {
  if (COLOR_MAP[normalized]) return COLOR_MAP[normalized];
  if (kind === "role") return "blue";
  if (kind === "plan") return "teal";
  if (kind === "accountType") return "indigo";
  return "gray";
}

export function StatusBadge({ value, kind = "status", size = "sm", className }: StatusBadgeProps) {
  const { t } = useLocale();
  const color = resolveColor(normalizeEnumKey(value), kind);
  return (
    <Badge
      variant="light"
      radius="sm"
      size={size}
      color={color}
      className={className}
      data-status-color={color}
    >
      {translateEnum(value, t)}
    </Badge>
  );
}
