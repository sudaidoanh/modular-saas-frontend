import { z } from "zod";

export const ChatContactSchema = z.object({
  user_id: z.string(),
  email: z.string(),
  full_name: z.string(),
  role: z.string().optional(),
  is_temp_maintenance: z.boolean().optional().default(false),
  is_self: z.boolean().optional().default(false),
});
export type ChatContact = z.infer<typeof ChatContactSchema>;
export const ChatContactListSchema = z.array(ChatContactSchema);

export const ChatMessageSchema = z.object({
  id: z.string(),
  room_key: z.string(),
  sender_user_id: z.string(),
  sender_email: z.string(),
  sender_name: z.string(),
  recipient_user_id: z.string().nullable().optional().default(null),
  body: z.string(),
  created_at: z.string().nullable().optional().default(null),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export const ChatMessageListSchema = z.array(ChatMessageSchema);

export const SupportTicketSchema = z.object({
  id: z.string(),
  ticket_number: z.string(),
  company_id: z.string(),
  company_slug: z.string(),
  company_name: z.string(),
  created_by_user_id: z.string(),
  created_by_email: z.string(),
  subject: z.string(),
  description: z.string().optional().default(""),
  category: z.string(),
  priority: z.string(),
  module_code: z.string().optional().default("general"),
  status: z.string(),
  assignee_user_id: z.string().nullable().optional().default(null),
  assignee_email: z.string().nullable().optional().default(null),
  assignee_name: z.string().nullable().optional().default(null),
  resolution_summary: z.string().optional().default(""),
  version_lock: z.number().int().optional().default(1),
  created_at: z.string().nullable().optional().default(null),
  updated_at: z.string().nullable().optional().default(null),
});
export type SupportTicket = z.infer<typeof SupportTicketSchema>;
export const SupportTicketListSchema = z.array(SupportTicketSchema);

export const SupportTicketMessageSchema = z.object({
  id: z.string(),
  ticket_id: z.string(),
  sender_realm: z.string(),
  sender_user_id: z.string(),
  sender_email: z.string(),
  sender_name: z.string(),
  body: z.string(),
  created_at: z.string().nullable().optional().default(null),
});
export type SupportTicketMessage = z.infer<typeof SupportTicketMessageSchema>;

export const SupportTicketDetailSchema = z.object({
  ticket: SupportTicketSchema,
  messages: z.array(SupportTicketMessageSchema),
});
export type SupportTicketDetail = z.infer<typeof SupportTicketDetailSchema>;

export const PlatformKanbanResponseSchema = z.object({
  columns: z.record(z.array(SupportTicketSchema)),
  column_counts: z.record(z.number().int()),
  assignees: z.array(ChatContactSchema),
  tickets: z.array(SupportTicketSchema),
  total: z.number().int(),
});
export type PlatformKanbanResponse = z.infer<typeof PlatformKanbanResponseSchema>;
