import { z } from "zod";

export const MaintenanceTechnicianSchema = z.object({
  user_id: z.string(),
  email: z.string(),
  full_name: z.string(),
  role: z.string(),
  is_temp_maintenance: z.boolean().optional().default(true),
  status: z.string(),
  is_expired: z.boolean(),
  is_revoked: z.boolean(),
  expires_at: z.string().nullable().optional().default(null),
  revoked_at: z.string().nullable().optional().default(null),
  notes: z.string().optional().default(""),
  created_at: z.string().nullable().optional().default(null),
});
export type MaintenanceTechnician = z.infer<typeof MaintenanceTechnicianSchema>;
export const MaintenanceTechnicianListSchema = z.array(MaintenanceTechnicianSchema);

export const MaintenanceAccessRequestSchema = z.object({
  id: z.string(),
  technician_user_id: z.string(),
  technician_email: z.string(),
  technician_name: z.string(),
  module_code: z.string(),
  reason: z.string().optional().default(""),
  status: z.string(),
  effective_status: z.string(),
  requested_duration_hours: z.number().int(),
  approved_by_email: z.string().nullable().optional().default(null),
  approved_at: z.string().nullable().optional().default(null),
  expires_at: z.string().nullable().optional().default(null),
  revoked_at: z.string().nullable().optional().default(null),
  review_note: z.string().optional().default(""),
  version_lock: z.number().int().optional().default(1),
  created_at: z.string().nullable().optional().default(null),
});
export type MaintenanceAccessRequest = z.infer<typeof MaintenanceAccessRequestSchema>;
export const MaintenanceAccessRequestListSchema = z.array(MaintenanceAccessRequestSchema);

export const TraceTableSnapshotSchema = z.object({
  table_name: z.string(),
  row_count: z.number().int(),
  sample_rows: z.array(z.record(z.unknown())),
});
export type TraceTableSnapshot = z.infer<typeof TraceTableSnapshotSchema>;

export const TraceDataResponseSchema = z.object({
  company_slug: z.string(),
  module_code: z.string(),
  read_only_transaction: z.boolean(),
  tables: z.array(TraceTableSnapshotSchema),
});
export type TraceDataResponse = z.infer<typeof TraceDataResponseSchema>;

export const TraceLogsResponseSchema = z.object({
  company_slug: z.string(),
  module_code: z.string(),
  read_only_transaction: z.boolean(),
  audit_logs: z.array(z.record(z.unknown())),
  outbox_events: z.array(z.record(z.unknown())),
});
export type TraceLogsResponse = z.infer<typeof TraceLogsResponseSchema>;
