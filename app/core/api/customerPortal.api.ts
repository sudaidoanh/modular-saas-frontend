import { API_ENDPOINTS } from "../constants";
import {
  CustomerOrderListSchema,
  CustomerOtpRequestResponseSchema,
  CustomerOtpVerifyResponseSchema,
  CustomerUnlockedLookupListSchema,
} from "../schemas";
import { httpRequest } from "./httpClient";

export const customerPortalApi = {
  requestCode: (email: string, companySlug?: string) =>
    httpRequest(API_ENDPOINTS.CUSTOMER_REQUEST_CODE, {
      method: "POST",
      companySlug,
      body: JSON.stringify({ email }),
      schema: CustomerOtpRequestResponseSchema,
    }),
  verifyCode: (email: string, code: string, companySlug?: string) =>
    httpRequest(API_ENDPOINTS.CUSTOMER_VERIFY, {
      method: "POST",
      companySlug,
      body: JSON.stringify({ email, code }),
      schema: CustomerOtpVerifyResponseSchema,
      suppressAuthRedirect: true,
    }),
  listOrders: (customerToken: string, companySlug?: string) =>
    httpRequest(API_ENDPOINTS.CUSTOMER_ORDERS, {
      token: customerToken,
      companySlug,
      schema: CustomerOrderListSchema,
      suppressGlobalError: true,
    }),
  listLookups: (customerToken: string, companySlug?: string) =>
    httpRequest(API_ENDPOINTS.CUSTOMER_LOOKUPS, {
      token: customerToken,
      companySlug,
      schema: CustomerUnlockedLookupListSchema,
      suppressGlobalError: true,
    }),
};
