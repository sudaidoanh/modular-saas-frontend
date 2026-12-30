import { PHASE4C_ENDPOINTS } from "../constants";
import {
  ChatContactListSchema,
  ChatMessageListSchema,
  ChatMessageSchema,
  PlatformKanbanResponseSchema,
  SupportTicketDetailSchema,
  SupportTicketListSchema,
  SupportTicketMessageSchema,
  SupportTicketSchema,
} from "../schemas";
import { buildQueryString, httpRequest } from "./httpClient";

type ChatListParams = {
  peer_user_id?: string;
  room_key?: string;
  page?: number;
  page_size?: number;
};
type ChatSendPayload = {
  body: string;
  recipient_user_id?: string | null;
  room_key?: string | null;
};

export const tenantMessagingApi = {
  listContacts: (token: string) =>
    httpRequest(PHASE4C_ENDPOINTS.ADMIN_MESSAGES_CONTACTS, {
      token,
      schema: ChatContactListSchema,
    }),

  listMessages: (token: string, params?: ChatListParams) =>
    httpRequest(`${PHASE4C_ENDPOINTS.ADMIN_MESSAGES}${buildQueryString(params ?? {})}`, {
      token,
      schema: ChatMessageListSchema,
    }),

  sendMessage: (token: string, payload: ChatSendPayload) =>
    httpRequest(PHASE4C_ENDPOINTS.ADMIN_MESSAGES, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
      schema: ChatMessageSchema,
    }),

  listTickets: (
    token: string,
    params?: { status?: string; priority?: string; page?: number; page_size?: number }
  ) =>
    httpRequest(`${PHASE4C_ENDPOINTS.ADMIN_SUPPORT_TICKETS}${buildQueryString(params ?? {})}`, {
      token,
      schema: SupportTicketListSchema,
    }),

  createTicket: (
    token: string,
    payload: {
      subject: string;
      description: string;
      category: string;
      priority: string;
      module_code: string;
    }
  ) =>
    httpRequest(PHASE4C_ENDPOINTS.ADMIN_SUPPORT_TICKETS, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
      schema: SupportTicketSchema,
    }),

  getTicketDetail: (token: string, ticketId: string) =>
    httpRequest(`${PHASE4C_ENDPOINTS.ADMIN_SUPPORT_TICKETS}/${encodeURIComponent(ticketId)}`, {
      token,
      schema: SupportTicketDetailSchema,
    }),

  replyTicket: (token: string, ticketId: string, body: string) =>
    httpRequest(
      `${PHASE4C_ENDPOINTS.ADMIN_SUPPORT_TICKETS}/${encodeURIComponent(ticketId)}/messages`,
      { method: "POST", token, body: JSON.stringify({ body }), schema: SupportTicketMessageSchema }
    ),
};

export const platformSupportApi = {
  listContacts: (token: string) =>
    httpRequest(PHASE4C_ENDPOINTS.PLATFORM_MESSAGES_CONTACTS, {
      token,
      schema: ChatContactListSchema,
    }),

  listMessages: (token: string, params?: ChatListParams) =>
    httpRequest(`${PHASE4C_ENDPOINTS.PLATFORM_MESSAGES}${buildQueryString(params ?? {})}`, {
      token,
      schema: ChatMessageListSchema,
    }),

  sendMessage: (token: string, payload: ChatSendPayload) =>
    httpRequest(PHASE4C_ENDPOINTS.PLATFORM_MESSAGES, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
      schema: ChatMessageSchema,
    }),

  getKanban: (
    token: string,
    params?: { priority?: string; company_slug?: string; assignee_user_id?: string; q?: string }
  ) =>
    httpRequest(`${PHASE4C_ENDPOINTS.PLATFORM_SUPPORT_KANBAN}${buildQueryString(params ?? {})}`, {
      token,
      schema: PlatformKanbanResponseSchema,
    }),

  listTickets: (
    token: string,
    params?: { status?: string; priority?: string; company_slug?: string; q?: string }
  ) =>
    httpRequest(`${PHASE4C_ENDPOINTS.PLATFORM_SUPPORT_TICKETS}${buildQueryString(params ?? {})}`, {
      token,
      schema: SupportTicketListSchema,
    }),

  getTicketDetail: (token: string, ticketId: string) =>
    httpRequest(`${PHASE4C_ENDPOINTS.PLATFORM_SUPPORT_TICKETS}/${encodeURIComponent(ticketId)}`, {
      token,
      schema: SupportTicketDetailSchema,
    }),

  updateTicket: (
    token: string,
    ticketId: string,
    payload: {
      status?: string;
      priority?: string;
      assignee_user_id?: string | null;
      resolution_summary?: string;
      version_lock?: number;
    }
  ) =>
    httpRequest(`${PHASE4C_ENDPOINTS.PLATFORM_SUPPORT_TICKETS}/${encodeURIComponent(ticketId)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
      schema: SupportTicketSchema,
    }),

  replyTicket: (token: string, ticketId: string, body: string) =>
    httpRequest(
      `${PHASE4C_ENDPOINTS.PLATFORM_SUPPORT_TICKETS}/${encodeURIComponent(ticketId)}/messages`,
      { method: "POST", token, body: JSON.stringify({ body }), schema: SupportTicketMessageSchema }
    ),
};
