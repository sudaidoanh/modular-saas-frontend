import { API_ENDPOINTS } from "../constants";
import { DashboardResponseSchema, IsolationProofSchema } from "../schemas";
import { httpRequest } from "./httpClient";

export const isolationApi = {
  dashboard: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_DASHBOARD, { token, schema: DashboardResponseSchema }),
  proof: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ISOLATION_PROOF, { token, schema: IsolationProofSchema }),
};
