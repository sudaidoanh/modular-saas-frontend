import { z } from "zod";

export const AuditLogSchema = z.object({
  id: z.string(),
  branch_id: z.string().nullable().optional().default(null),
  branch_name: z.string().nullable().optional().default(null),
  actor_email: z.string(),
  actor_role: z.string(),
  action: z.string(),
  resource_type: z.string(),
  resource_id: z.string(),
  metadata: z.record(z.unknown()).optional().default({}),
  request_id: z.string().nullable().optional().default(null),
  created_at: z.string(),
});
export type AuditLog = z.infer<typeof AuditLogSchema>;
export const AuditLogListSchema = z.array(AuditLogSchema);

export const OutboxEventSchema = z.object({
  id: z.string(),
  aggregate_type: z.string(),
  aggregate_id: z.string(),
  event_type: z.string(),
  payload: z.record(z.unknown()).optional().default({}),
  status: z.string(),
  attempts: z.number(),
  max_attempts: z.number(),
  last_error: z.string().optional().default(""),
  processed_at: z.string().nullable().optional().default(null),
  request_id: z.string().nullable().optional().default(null),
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

export const AsyncJobTraceItemSchema = z
  .object({
    id: z.string(),
    job_type: z.string(),
    status: z.string(),
    cloud_provider: z.string().optional().default(""),
    queue_lane: z.string().optional().default(""),
    message_id: z.string().optional().default(""),
    summary_json: z.record(z.unknown()).optional().default({}),
    error_message: z.string().optional().default(""),
    request_id: z.string().nullable().optional().default(null),
    created_at: z.string().optional().default(""),
  })
  .passthrough();
export type AsyncJobTraceItem = z.infer<typeof AsyncJobTraceItemSchema>;

export const PaymentLedgerTraceItemSchema = z
  .object({
    id: z.string(),
    provider: z.string().optional().default("sandbox"),
    event_id: z.string().optional().default(""),
    payment_type: z.string().optional().default(""),
    reference_id: z.string().nullable().optional().default(null),
    status: z.string().optional().default(""),
    amount_cents: z.number().optional().default(0),
    currency: z.string().optional().default("USD"),
    request_id: z.string().nullable().optional().default(null),
    created_at: z.string().optional().default(""),
  })
  .passthrough();
export type PaymentLedgerTraceItem = z.infer<typeof PaymentLedgerTraceItemSchema>;

export const RequestTraceCountsSchema = z.object({
  audit_logs: z.number().int().optional().default(0),
  outbox_events: z.number().int().optional().default(0),
  async_jobs: z.number().int().optional().default(0),
  payment_ledger: z.number().int().optional().default(0),
});
export type RequestTraceCounts = z.infer<typeof RequestTraceCountsSchema>;

export const RequestTraceTimelineSchema = z.object({
  request_id: z.string(),
  company_slug: z.string(),
  counts: RequestTraceCountsSchema,
  audit_logs: z.array(AuditLogSchema).optional().default([]),
  outbox_events: z.array(OutboxEventSchema).optional().default([]),
  async_jobs: z.array(AsyncJobTraceItemSchema).optional().default([]),
  payment_ledger: z.array(PaymentLedgerTraceItemSchema).optional().default([]),
});
export type RequestTraceTimeline = z.infer<typeof RequestTraceTimelineSchema>;
