import { z } from "zod";

export const NotificationSeveritySchema = z
  .enum(["info", "success", "warning", "error"])
  .catch("info");
export type NotificationSeverity = z.infer<typeof NotificationSeveritySchema>;

export const NotificationEventSchema = z.object({
  id: z.string(),
  channel: z.string(),
  event_type: z.string(),
  severity: NotificationSeveritySchema,
  title: z.string(),
  message: z.string(),
  metadata: z.record(z.unknown()).optional().default({}),
  request_id: z.string().nullable().optional().default(null),
  read: z.boolean().optional().default(false),
  created_at: z.string(),
});
export type NotificationEvent = z.infer<typeof NotificationEventSchema>;

export const NotificationListResponseSchema = z.object({
  unread_count: z.number().int(),
  notifications: z.array(NotificationEventSchema),
});
export type NotificationListResponse = z.infer<typeof NotificationListResponseSchema>;

export const NotificationMarkReadResponseSchema = z.object({
  marked_read: z.number().int().optional().default(0),
});
export type NotificationMarkReadResponse = z.infer<typeof NotificationMarkReadResponseSchema>;

export const OutboxQueuePartitionSchema = z.object({
  queue_id: z.string(),
  depth: z.number().int(),
  processed: z.number().int(),
  busy: z.boolean(),
});
export type OutboxQueuePartition = z.infer<typeof OutboxQueuePartitionSchema>;

export const OutboxScaleEventSchema = z.object({
  action: z.string(),
  active_queues: z.number().int(),
  reason: z.string(),
  depth: z.number().int(),
  avg_latency_ms: z.number(),
  timestamp: z.string(),
});
export type OutboxScaleEvent = z.infer<typeof OutboxScaleEventSchema>;

export const OutboxQueueConnectionsSchema = z.object({
  platform_connections: z.number().int(),
  tenant_connections: z.number().int(),
});
export type OutboxQueueConnections = z.infer<typeof OutboxQueueConnectionsSchema>;

export const OutboxQueueMetricsSchema = z.object({
  running: z.boolean(),
  auto_dispatch_enabled: z.boolean(),
  active_queues: z.number().int(),
  min_queues: z.number().int(),
  max_queues: z.number().int(),
  total_depth: z.number().int(),
  total_dispatched: z.number().int(),
  total_relayed: z.number().int(),
  total_failed: z.number().int(),
  total_dead_lettered: z.number().int(),
  scale_up_count: z.number().int(),
  scale_down_count: z.number().int(),
  avg_latency_ms: z.number(),
  queues: z.array(OutboxQueuePartitionSchema),
  recent_scale_events: z.array(OutboxScaleEventSchema),
  connections: OutboxQueueConnectionsSchema.optional(),
});
export type OutboxQueueMetrics = z.infer<typeof OutboxQueueMetricsSchema>;

export const OutboxDispatchResponseSchema = z.object({
  dispatched_count: z.number().int(),
  queue_metrics: OutboxQueueMetricsSchema,
});
export type OutboxDispatchResponse = z.infer<typeof OutboxDispatchResponseSchema>;
