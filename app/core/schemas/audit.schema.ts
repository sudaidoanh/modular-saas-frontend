import { z } from "zod";

export const AuditLogSchema = z.object({
  id: z.string(),
  branch_id: z.string().nullable(),
  branch_name: z.string().nullable().optional().default(null),
  actor_email: z.string(),
  actor_role: z.string(),
  action: z.string(),
  resource_type: z.string(),
  resource_id: z.string(),
  metadata: z.record(z.unknown()),
  created_at: z.string(),
});
export type AuditLog = z.infer<typeof AuditLogSchema>;
export const AuditLogListSchema = z.array(AuditLogSchema);

export const OutboxEventSchema = z.object({
  id: z.string(),
  aggregate_type: z.string(),
  aggregate_id: z.string(),
  event_type: z.string(),
  payload: z.record(z.unknown()),
  status: z.string(),
  attempts: z.number(),
  max_attempts: z.number(),
  last_error: z.string(),
  processed_at: z.string().nullable(),
  created_at: z.string(),
});
export type OutboxEvent = z.infer<typeof OutboxEventSchema>;
export const OutboxEventListSchema = z.array(OutboxEventSchema);

export const OutboxRelayResponseSchema = z.object({
  relayed_count: z.number(),
  failed_count: z.number(),
  dead_lettered_count: z.number(),
});
export type OutboxRelayResponse = z.infer<typeof OutboxRelayResponseSchema>;
