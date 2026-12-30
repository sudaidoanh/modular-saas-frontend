import { API_ENDPOINTS } from "../constants";
import { JobsResponseSchema } from "../schemas";
import { httpRequest, httpRequestBlob } from "./httpClient";

export const jobsApi = {
  list: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_JOBS, { token, schema: JobsResponseSchema }),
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
