import { API_ENDPOINTS } from "../constants";
import { JobsResponseSchema } from "../schemas";
import {
  buildQueryString,
  httpRequest,
  httpRequestBlob,
  httpRequestWithResponse,
  parseTotalCountHeader,
} from "./httpClient";

export const jobsApi = {
  list: (token: string, requestId?: string) => {
    const qs = buildQueryString({ request_id: requestId });
    return httpRequest(`${API_ENDPOINTS.ADMIN_JOBS}${qs}`, { token, schema: JobsResponseSchema });
  },
  listPaginated: async (
    token: string,
    params?: {
      status?: string;
      jobType?: string;
      requestId?: string;
      page?: number;
      pageSize?: number;
    }
  ) => {
    const qs = buildQueryString({
      status: params?.status,
      job_type: params?.jobType,
      request_id: params?.requestId,
      page: params?.page,
      page_size: params?.pageSize,
    });
    const { data, headers } = await httpRequestWithResponse(`${API_ENDPOINTS.ADMIN_JOBS}${qs}`, {
      token,
      schema: JobsResponseSchema,
    });
    return {
      ...data,
      items: data.jobs,
      total: parseTotalCountHeader(headers, data.jobs.length),
    };
  },
  importProducts: (token: string, formData: FormData) =>
    httpRequest<{ storage_location: string; message_id: string }>(API_ENDPOINTS.ADMIN_JOBS_IMPORT, {
      method: "POST",
      token,
      body: formData,
    }),
  exportOrders: (token: string) =>
    httpRequest<{ message_id: string }>(API_ENDPOINTS.ADMIN_JOBS_EXPORT, {
      method: "POST",
      token,
    }),
  processWorker: (token: string) =>
    httpRequest<{ processed: unknown[]; dead_lettered: unknown[] }>(
      API_ENDPOINTS.ADMIN_JOBS_PROCESS,
      { method: "POST", token }
    ),
  downloadExportBlob: (token: string, companySlug: string, jobId: string): Promise<Blob> =>
    httpRequestBlob(`${API_ENDPOINTS.ADMIN_JOBS}/${jobId}/download`, {
      token,
      companySlug,
    }),
};
