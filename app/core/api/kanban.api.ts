import { API_ENDPOINTS } from "../constants";
import {
  TenantKanbanBoardSchema,
  TenantKanbanCommentSchema,
  TenantKanbanDeleteResultSchema,
  TenantKanbanTaskDetailSchema,
  TenantKanbanTaskSchema,
} from "../schemas";
import { buildQueryString, generateIdempotencyKey, httpRequest } from "./httpClient";

export interface TenantKanbanBoardParams {
  priority?: string;
  assignee_user_id?: string;
  branch_id?: string;
  q?: string;
}

export interface CreateTenantKanbanTaskPayload {
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  assignee_user_id?: string | null;
  branch_id?: string | null;
  due_date?: string | null;
  tags?: string[];
}

export interface UpdateTenantKanbanTaskPayload {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  assignee_user_id?: string | null;
  branch_id?: string | null;
  due_date?: string | null;
  tags?: string[];
  position?: number;
  version_lock: number;
}

export const tenantKanbanApi = {
  getBoard: (token: string, params?: TenantKanbanBoardParams) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_KANBAN_BOARD}${buildQueryString({ ...params })}`, {
      token,
      schema: TenantKanbanBoardSchema,
    }),

  createTask: (token: string, payload: CreateTenantKanbanTaskPayload, idempotencyKey?: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_KANBAN_TASKS, {
      method: "POST",
      token,
      idempotencyKey: idempotencyKey ?? generateIdempotencyKey("kanban-task"),
      body: JSON.stringify(payload),
      schema: TenantKanbanTaskSchema,
    }),

  getTaskDetail: (token: string, taskId: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_KANBAN_TASKS}/${encodeURIComponent(taskId)}`, {
      token,
      schema: TenantKanbanTaskDetailSchema,
    }),

  updateTask: (token: string, taskId: string, payload: UpdateTenantKanbanTaskPayload) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_KANBAN_TASKS}/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
      schema: TenantKanbanTaskSchema,
    }),

  deleteTask: (token: string, taskId: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_KANBAN_TASKS}/${encodeURIComponent(taskId)}`, {
      method: "DELETE",
      token,
      schema: TenantKanbanDeleteResultSchema,
    }),

  addComment: (token: string, taskId: string, body: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_KANBAN_TASKS}/${encodeURIComponent(taskId)}/comments`, {
      method: "POST",
      token,
      body: JSON.stringify({ body }),
      schema: TenantKanbanCommentSchema,
    }),
};
