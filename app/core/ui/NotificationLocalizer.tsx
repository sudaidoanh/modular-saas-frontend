import type { Locale, TranslationDictionary } from "~/core/i18n/types";
import type { NotificationEvent } from "~/core/schemas";
import { formatLocalizedDateTime, translateEnum } from "./StatusBadge";

export interface LocalizedNotification {
  title: string;
  message: string;
  eventLabel: string;
  formattedTime: string;
}

const VI_EVENTS: Record<string, readonly [badge: string, title: string]> = {
  "team.invited": ["Mời thành viên", "Đã mời thành viên mới"],
  "maintenance.tech_created": ["Tạo KTV bảo trì", "Đã tạo kỹ thuật viên bảo trì tạm thời"],
  "maintenance.tech_revoked": ["Thu hồi KTV bảo trì", "Đã thu hồi kỹ thuật viên bảo trì"],
  "maintenance.access_requested": ["Yêu cầu bảo trì", "Yêu cầu quyền truy cập bảo trì"],
  "maintenance.access_approved": ["Duyệt bảo trì", "Đã phê duyệt quyền bảo trì"],
  "maintenance.access_rejected": ["Từ chối bảo trì", "Đã từ chối yêu cầu bảo trì"],
  "maintenance.access_revoked": ["Thu hồi bảo trì", "Đã thu hồi quyền truy cập bảo trì"],
  "message.tenant_received": ["Tin nhắn doanh nghiệp", "Tin nhắn mới trong doanh nghiệp"],
  "message.platform_received": ["Tin nhắn Platform", "Tin nhắn mới từ đội ngũ Platform"],
  "support.ticket_created": ["Tạo phiếu hỗ trợ", "Phiếu hỗ trợ mới"],
  "support.ticket_message": ["Tin nhắn phiếu hỗ trợ", "Tin nhắn mới trên phiếu hỗ trợ"],
  "support.ticket_updated": ["Cập nhật phiếu hỗ trợ", "Cập nhật phiếu hỗ trợ"],
  "support.ticket_reply": ["Phản hồi phiếu hỗ trợ", "Phản hồi mới trên phiếu hỗ trợ"],
  "kanban.task_created": ["Tạo công việc", "Công việc Kanban mới"],
  "kanban.task_updated": ["Cập nhật công việc", "Cập nhật công việc Kanban"],
  "kanban.task_commented": ["Bình luận công việc", "Bình luận mới trên công việc"],
  "company.provisioned": ["Khởi tạo công ty", "Đã khởi tạo công ty"],
  "company.status_changed": ["Trạng thái công ty", "Đã cập nhật trạng thái công ty"],
  "billing.monthly_close": ["Chốt sổ tháng", "Hoàn tất chốt sổ thanh toán tháng"],
  "module.subscribed": ["Đăng ký module", "Đã đăng ký module mới"],
  "module.cancelled": ["Hủy module", "Đã hủy đăng ký module"],
  "module.restored": ["Khôi phục module", "Đã khôi phục module"],
  "plan.cancelled": ["Hủy gói dịch vụ", "Đã hủy gói dịch vụ"],
  "plan.restored": ["Khôi phục gói dịch vụ", "Đã khôi phục gói dịch vụ"],
  "order.paid": ["Đơn hàng đã thanh toán", "Đơn hàng đã thanh toán"],
  "order.refunded": ["Hoàn tiền đơn hàng", "Đã hoàn tiền đơn hàng"],
  "outbox.queue_scaled_up": ["Mở rộng hàng đợi Outbox", "Hàng đợi Outbox đã mở rộng"],
  "outbox.scale_up": ["Mở rộng hàng đợi Outbox", "Hàng đợi Outbox đã mở rộng"],
  "outbox.relayed": ["Chuyển tiếp Outbox", "Đã chuyển tiếp sự kiện Outbox"],
  "outbox.dead_lettered": ["Sự kiện Outbox lỗi (DLQ)", "Sự kiện Outbox chuyển vào DLQ"],
};

function localizeViTitle(item: NotificationEvent, baseTitle: string): string {
  const rawTitle = item.title || "";
  const ticketCode = rawTitle.match(/\b((?:TKT|SUP|TSK|TASK|KAN)-[A-Z0-9-]+)\b/i)?.[1];
  if (ticketCode) return `${baseTitle} (${ticketCode})`;
  const orderCode = rawTitle.match(/\bORD-[A-Z0-9-]+\b|#\d+\b/i)?.[0];
  if (orderCode) return `${baseTitle} (${orderCode})`;
  const fromSender = rawTitle.match(/\bfrom\s+(.+)$/i)?.[1]?.trim();
  if (fromSender) return `${baseTitle} — ${fromSender}`;
  const colonSuffix = rawTitle.match(/:\s*(.+)$/)?.[1]?.trim();
  if (colonSuffix && item.event_type.startsWith("support.")) return `${baseTitle}: ${colonSuffix}`;
  return baseTitle;
}

function localizeViMessage(item: NotificationEvent, t: TranslationDictionary): string {
  const msg = (item.message || "").trim();
  if (!msg) return msg;

  const schemaReady = msg.match(/^Schema\s+(\S+)\s+is ready\.?$/i);
  if (schemaReady) return `Schema ${schemaReady[1]} đã sẵn sàng.`;

  const orderPaid = msg.match(/^Order\s+(\S+)\s+(?:settled|paid|completed)\.?$/i);
  if (orderPaid) return `Đơn hàng ${orderPaid[1]} đã thanh toán.`;

  const orderRefunded = msg.match(/^Order\s+(\S+)\s+refunded(?:\s*(.*))?$/i);
  if (orderRefunded) {
    const rest = (orderRefunded[2] ?? "").replace(/^[.\s:,;-]+|[.\s]+$/g, "");
    return rest
      ? `Đơn hàng ${orderRefunded[1]} đã hoàn tiền (${rest}).`
      : `Đơn hàng ${orderRefunded[1]} đã hoàn tiền.`;
  }

  const partitions = msg.match(/Active partitions increased to (\d+)/i);
  if (partitions)
    return `Số phân vùng hàng đợi đang hoạt động đã tăng lên ${partitions[1]} khi tải tăng đột biến.`;

  const statusChange = msg.match(/(?:status\s+(?:changed|updated)|moved)\s+to\s+([a-z0-9_-]+)/i);
  if (statusChange) {
    const label = translateEnum(statusChange[1], t);
    const taskCode = msg.match(/\b((?:TSK|TASK|KAN)-[A-Z0-9-]+)\b/i)?.[1];
    if (taskCode) return `Công việc ${taskCode} đã chuyển sang trạng thái "${label}".`;
    const code = msg.match(/\b((?:TKT|SUP)-[A-Z0-9-]+)\b/i)?.[1];
    return code
      ? `Phiếu ${code} đã chuyển sang trạng thái "${label}".`
      : `Trạng thái đã chuyển sang "${label}".`;
  }
  const commentMatch = msg.match(/^New comment from\s+([^:]+):\s*([\s\S]*)$/i);
  if (commentMatch) return `Bình luận mới từ ${commentMatch[1].trim()}: ${commentMatch[2]}`;
  const taskCreated = msg.match(/^Task\s+(\S+)\s+created(?::\s*(.*))?$/i);
  if (taskCreated) {
    const detail = taskCreated[2]?.trim();
    return detail
      ? `Đã tạo công việc ${taskCreated[1]}: ${detail}`
      : `Đã tạo công việc ${taskCreated[1]}.`;
  }

  const invited = msg.match(/^(.+?)\s+(?:was\s+)?invited\b/i);
  if (invited && item.event_type === "team.invited") {
    return `${invited[1].trim()} đã được mời vào không gian làm việc.`;
  }

  const modMatch = msg.match(/Module\s+([a-z0-9_-]+)\s+(subscribed|cancelled|restored)/i);
  if (modMatch) {
    const verb =
      modMatch[2].toLowerCase() === "subscribed"
        ? "đã được đăng ký"
        : modMatch[2].toLowerCase() === "cancelled"
          ? "đã bị hủy"
          : "đã được khôi phục";
    return `Module ${modMatch[1]} ${verb}.`;
  }

  const planMatch = msg.match(/Plan\s+([a-z0-9_-]+)\s+(cancelled|restored)/i);
  if (planMatch) {
    const planLabel = translateEnum(planMatch[1], t);
    return planMatch[2].toLowerCase() === "cancelled"
      ? `${planLabel} đã được đặt lịch hủy.`
      : `${planLabel} đã được khôi phục.`;
  }

  const relayed = msg.match(/Relayed\s+(\d+)\s+outbox/i);
  if (relayed) return `Đã chuyển tiếp ${relayed[1]} sự kiện Outbox.`;

  if (/dead[- ]letter/i.test(msg)) return `Sự kiện Outbox đã chuyển vào hàng đợi lỗi (DLQ): ${msg}`;
  if (/monthly billing|invoices? generated/i.test(msg))
    return `Đã chốt sổ thanh toán tháng: ${msg}`;
  if (/^New reply from\s+([^:]+):\s*(.*)$/i.test(msg)) {
    const [, sender, body] = msg.match(/^New reply from\s+([^:]+):\s*(.*)$/i)!;
    return `Phản hồi mới từ ${sender.trim()}: ${body}`;
  }
  if (/temporary technician|maintenance technician/i.test(msg)) {
    if (/revoked/i.test(msg)) return `Đã thu hồi quyền kỹ thuật viên bảo trì (${msg}).`;
    if (/created|provisioned/i.test(msg)) return `Đã tạo kỹ thuật viên bảo trì tạm thời (${msg}).`;
  }
  if (/maintenance access/i.test(msg)) {
    if (/approved/i.test(msg)) return `Yêu cầu truy cập bảo trì đã được phê duyệt.`;
    if (/rejected/i.test(msg)) return `Yêu cầu truy cập bảo trì đã bị từ chối.`;
    if (/revoked/i.test(msg)) return `Quyền truy cập bảo trì đã bị thu hồi.`;
    if (/requested/i.test(msg)) return `Có yêu cầu cấp quyền truy cập bảo trì mới.`;
  }
  return msg;
}

export function localizeNotification(
  item: NotificationEvent,
  locale: Locale,
  t: TranslationDictionary
): LocalizedNotification {
  const formattedTime = formatLocalizedDateTime(item.created_at, locale);
  const key = (item.event_type || "").trim().toLowerCase();

  if (locale !== "vi") {
    return {
      title: item.title,
      message: item.message,
      eventLabel: item.event_type,
      formattedTime,
    };
  }

  const viEntry = VI_EVENTS[key];
  const eventLabel = viEntry ? viEntry[0] : item.event_type;
  const title = viEntry ? localizeViTitle(item, viEntry[1]) : item.title;
  const message = localizeViMessage(item, t);
  return { title, message, eventLabel, formattedTime };
}
