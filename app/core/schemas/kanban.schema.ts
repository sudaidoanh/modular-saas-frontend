import { z } from "zod";

export const TenantKanbanAssigneeSchema = z.object({
  user_id: z.string(),
  email: z.string(),
  full_name: z.string(),
  role: z.string().optional().default(""),
});
export type TenantKanbanAssignee = z.infer<typeof TenantKanbanAssigneeSchema>;

export const TenantKanbanBranchSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
});
export type TenantKanbanBranch = z.infer<typeof TenantKanbanBranchSchema>;

export const TenantKanbanTaskSchema = z.object({
  id: z.string(),
  company_id: z.string(),
  branch_id: z.string().nullable().optional().default(null),
  branch_name: z.string().nullable().optional().default(null),
  task_number: z.string(),
  title: z.string(),
  description: z.string().optional().default(""),
  status: z.string(),
  priority: z.string(),
  assignee_user_id: z.string().nullable().optional().default(null),
  assignee_name: z.string().nullable().optional().default(null),
  assignee_email: z.string().nullable().optional().default(null),
  due_date: z.string().nullable().optional().default(null),
  tags: z.array(z.string()).optional().default([]),
  position: z.number().int().optional().default(0),
  comment_count: z.number().int().optional().default(0),
  version_lock: z.number().int().min(1),
  created_by_email: z.string().nullable().optional().default(null),
  created_at: z.string().nullable().optional().default(null),
  updated_at: z.string().nullable().optional().default(null),
});
export type TenantKanbanTask = z.infer<typeof TenantKanbanTaskSchema>;

export const TenantKanbanCommentSchema = z.object({
  id: z.string(),
  task_id: z.string(),
  author_user_id: z.string(),
  author_email: z.string(),
  author_name: z.string(),
  body: z.string(),
  created_at: z.string().nullable().optional().default(null),
});
export type TenantKanbanComment = z.infer<typeof TenantKanbanCommentSchema>;

export const TenantKanbanTaskDetailSchema = z.object({
  task: TenantKanbanTaskSchema,
  comments: z.array(TenantKanbanCommentSchema),
});
export type TenantKanbanTaskDetail = z.infer<typeof TenantKanbanTaskDetailSchema>;

export const TenantKanbanBoardSchema = z.object({
  statuses: z.array(z.string()),
  columns: z.record(z.array(TenantKanbanTaskSchema)),
  column_counts: z.record(z.number().int()),
  total: z.number().int(),
  assignees: z.array(TenantKanbanAssigneeSchema),
  branches: z.array(TenantKanbanBranchSchema),
});
export type TenantKanbanBoard = z.infer<typeof TenantKanbanBoardSchema>;

export const TenantKanbanDeleteResultSchema = z.object({
  deleted: z.boolean(),
  id: z.string(),
});
export type TenantKanbanDeleteResult = z.infer<typeof TenantKanbanDeleteResultSchema>;
