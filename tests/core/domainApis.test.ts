import { afterEach, describe, expect, it, vi } from "vitest";
import {
  accountingApi,
  auditApi,
  authApi,
  billingApi,
  blogApi,
  branchesApi,
  commerceApi,
  customerPortalApi,
  hrmApi,
  inventoryApi,
  jobsApi,
  lookupApi,
  platformApi,
  publicSeoApi,
  teamApi,
} from "~/core/api/domainApis";
import { ApiError } from "~/core/api/httpClient";
import { API_ENDPOINTS } from "~/core/constants";

function mockJsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...extraHeaders },
  });
}

describe("domainApis PR #2 endpoints", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calls commerceApi.refundOrder and commerceApi.listOrderRefunds", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse({ id: "ref-1" }))
      .mockResolvedValueOnce(
        mockJsonResponse([
          {
            id: "ref-1",
            order_id: "ord-1",
            branch_id: "b-1",
            amount_cents: 5000,
            commission_reversal_cents: 50,
            reason: "Customer request",
            restock_items: true,
            refunded_by_email: "owner@kuro.dev",
            created_at: "2026-12-30T00:00:00Z",
          },
        ])
      );

    await commerceApi.refundOrder("tok-1", "ord-1", {
      amount_cents: 5000,
      reason: "Customer request",
      restock_items: true,
    });
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_ORDERS}/ord-1/refund`);
    expect(fetchSpy.mock.calls[0]?.[1]?.method).toBe("POST");

    const refunds = await commerceApi.listOrderRefunds("tok-1", "ord-1");
    expect(refunds).toHaveLength(1);
    expect(refunds[0]?.amount_cents).toBe(5000);
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_ORDERS}/ord-1/refunds`);
  });

  it("calls hrmApi.listPayrollRuns and hrmApi.runPayroll", async () => {
    const sampleRun = {
      id: "pr-1",
      branch_id: "b-1",
      branch_name: "HQ",
      pay_month: "2026-12",
      employee_count: 3,
      total_salary_cents: 450000,
      journal_entry_id: "je-1",
      entry_number: "JE-001",
      status: "posted",
      run_by_email: "owner@kuro.dev",
      created_at: "2026-12-30T00:00:00Z",
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleRun]))
      .mockResolvedValueOnce(mockJsonResponse(sampleRun));

    const runs = await hrmApi.listPayrollRuns("tok-1", "b-1");
    expect(runs).toHaveLength(1);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_HRM_PAYROLL}?branch_id=b-1`
    );

    const created = await hrmApi.runPayroll("tok-1", { pay_month: "2026-12", branch_id: "b-1" });
    expect(created.pay_month).toBe("2026-12");
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(API_ENDPOINTS.ADMIN_HRM_PAYROLL_RUN);
  });

  it("calls accountingApi trialBalance, financialStatements, and period locks", async () => {
    const tb = {
      balanced: true,
      total_debit_cents: 0,
      total_credit_cents: 0,
      trial_balance: [],
      recent_entries: [],
    };
    const fs = {
      branch_id: "b-1",
      date_from: "2026-12-01",
      date_to: "2026-12-31",
      profit_and_loss: {
        revenue_accounts: [],
        expense_accounts: [],
        total_revenue_cents: 0,
        total_expense_cents: 0,
        net_income_cents: 0,
      },
      balance_sheet: {
        asset_accounts: [],
        liability_accounts: [],
        equity_accounts: [],
        total_assets_cents: 0,
        total_liabilities_cents: 0,
        total_equity_cents: 0,
        net_income_cents: 0,
        total_equity_plus_net_income_cents: 0,
        balanced: true,
      },
    };
    const lock = {
      id: "lock-1",
      period_month: "2026-12",
      locked_by_email: "accountant@kuro.dev",
      locked_at: "2026-12-31T00:00:00Z",
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse(tb))
      .mockResolvedValueOnce(mockJsonResponse(fs))
      .mockResolvedValueOnce(mockJsonResponse([lock]))
      .mockResolvedValueOnce(mockJsonResponse(lock))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await accountingApi.trialBalance("tok-1", {
      branchId: "b-1",
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
    });
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_ACCOUNTING_TB}?branch_id=b-1&date_from=2026-12-01&date_to=2026-12-31`
    );

    const statements = await accountingApi.financialStatements("tok-1", { branchId: "b-1" });
    expect(statements.balance_sheet.balanced).toBe(true);
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_ACCOUNTING_STATEMENTS}?branch_id=b-1`
    );

    const locks = await accountingApi.listPeriodLocks("tok-1");
    expect(locks[0]?.period_month).toBe("2026-12");

    const locked = await accountingApi.lockPeriod("tok-1", "2026-12");
    expect(locked.period_month).toBe("2026-12");
    expect(fetchSpy.mock.calls[3]?.[1]?.method).toBe("POST");

    await accountingApi.unlockPeriod("tok-1", "2026-12");
    expect(fetchSpy.mock.calls[4]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_ACCOUNTING_PERIOD_LOCKS}/2026-12`
    );
    expect(fetchSpy.mock.calls[4]?.[1]?.method).toBe("DELETE");
  });

  it("calls billingApi.fetchPrintableInvoiceHtml and platformApi.markOverdueInvoices", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("<html><body>Invoice</body></html>", { status: 200 }))
      .mockResolvedValueOnce(mockJsonResponse({ overdue_count: 2, invoices: [] }));

    const html = await billingApi.fetchPrintableInvoiceHtml("tok-1", "kuro-group", "inv-1");
    expect(html).toContain("<html>");
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_BILLING_INVOICES}/inv-1/printable`
    );
    expect(fetchSpy.mock.calls[0]?.[1]?.headers).toEqual({
      Authorization: "Bearer tok-1",
      "X-Company-Slug": "kuro-group",
      "X-Request-ID": expect.any(String),
    });

    const overdue = await platformApi.markOverdueInvoices("tok-1", "2027-01-15");
    expect(overdue.overdue_count).toBe(2);
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(API_ENDPOINTS.PLATFORM_MARK_OVERDUE);
    expect(fetchSpy.mock.calls[1]?.[1]?.body).toBe(JSON.stringify({ as_of_date: "2027-01-15" }));
  });

  it("parses JSON detail on billingApi.fetchPrintableInvoiceHtml errors and falls back to HTTP status", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Invoice inv-missing not found" }, 404))
      .mockResolvedValueOnce(new Response("Bad Gateway", { status: 502 }));

    await expect(
      billingApi.fetchPrintableInvoiceHtml("tok-1", "kuro-group", "inv-missing")
    ).rejects.toThrow("Invoice inv-missing not found");

    await expect(
      billingApi.fetchPrintableInvoiceHtml("tok-1", "kuro-group", "inv-err")
    ).rejects.toThrow("HTTP 502");
  });
});

describe("domainApis PR #3 endpoints", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calls inventoryApi.list, upsertStock, listTransfers, and transfer", async () => {
    const sampleInv = {
      id: "inv-1",
      branch_id: "b-1",
      branch_name: "HQ",
      branch_code: "HQ",
      product_id: "p-1",
      sku: "KURO-01",
      product_name: "Kuro Tee",
      stock_qty: 30,
      updated_at: "2026-12-30T00:00:00Z",
    };
    const sampleTransfer = {
      id: "tr-1",
      product_id: "p-1",
      sku: "KURO-01",
      product_name: "Kuro Tee",
      from_branch_id: "b-1",
      from_branch_name: "HQ",
      to_branch_id: "b-2",
      to_branch_name: "D3",
      quantity: 5,
      notes: "Rebalance",
      transferred_by_email: "owner@kuro.dev",
      created_at: "2026-12-30T01:00:00Z",
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleInv]))
      .mockResolvedValueOnce(mockJsonResponse(sampleInv))
      .mockResolvedValueOnce(mockJsonResponse([sampleTransfer]))
      .mockResolvedValueOnce(mockJsonResponse(sampleTransfer));

    const list = await inventoryApi.list("tok-1", { branchId: "b-1", q: "KURO" });
    expect(list).toHaveLength(1);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_INVENTORY}?branch_id=b-1&q=KURO`
    );

    const updated = await inventoryApi.upsertStock("tok-1", {
      branch_id: "b-1",
      product_id: "p-1",
      stock_qty: 30,
    });
    expect(updated.stock_qty).toBe(30);
    expect(fetchSpy.mock.calls[1]?.[1]?.method).toBe("PUT");

    const transfers = await inventoryApi.listTransfers("tok-1", "b-1");
    expect(transfers).toHaveLength(1);
    expect(fetchSpy.mock.calls[2]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_INVENTORY_TRANSFERS}?branch_id=b-1`
    );

    const createdTransfer = await inventoryApi.transfer("tok-1", {
      product_id: "p-1",
      from_branch_id: "b-1",
      to_branch_id: "b-2",
      quantity: 5,
      notes: "Rebalance",
    });
    expect(createdTransfer.quantity).toBe(5);
    expect(fetchSpy.mock.calls[3]?.[1]?.method).toBe("POST");
  });

  it("calls publicSeoApi.getProduct, getBlogPost, and getSitemapData with company slug", async () => {
    const company = {
      id: "c-1",
      slug: "kuro-group",
      name: "Kuro Group",
      industry: "fashion",
      schema_name: "company_kuro_group",
      plan_code: "enterprise",
      enabled_modules: ["commerce", "blog"],
    };
    const uiConfig = {
      company_id: "c-1",
      slug: "kuro-group",
      industry: "fashion",
      schema_name: "company_kuro_group",
      brand_name: "Kuro Group",
      tagline: "Tagline",
      accent_color: "#C2410C",
      surface_theme: "warm",
      seo_title: "Kuro",
      seo_description: "Desc",
      seo_keywords: "kuro",
      header_menu: [],
      homepage_blocks: [],
      sidebar_items: [],
      dashboard_panels: [],
      updated_at: "2026-12-30T00:00:00Z",
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse({
          company,
          ui_config: uiConfig,
          product: {
            id: "p-1",
            branch_id: null,
            category_id: null,
            category_name: null,
            category_slug: null,
            sku: "SKU-1",
            name: "Item",
            description: "Desc",
            price_cents: 1000,
            currency: "USD",
            stock_qty: 5,
            image_url: "",
            is_active: true,
          },
          branch_stock: [],
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          company,
          ui_config: uiConfig,
          post: {
            id: "post-1",
            slug: "hello-world",
            title: "Hello",
            excerpt: "Excerpt",
            content_md: "# Hi",
            seo_title: "Hello",
            seo_description: "Excerpt",
            author_name: "Admin",
            is_published: true,
            published_at: "2026-12-30T00:00:00Z",
          },
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          company_slug: "kuro-group",
          brand_name: "Kuro Group",
          updated_at: "2026-12-30T00:00:00Z",
          product_skus: [{ sku: "SKU-1", updated_at: "2026-12-30T00:00:00Z" }],
          blog_slugs: [{ slug: "hello-world", published_at: "2026-12-30T00:00:00Z" }],
        })
      );

    const product = await publicSeoApi.getProduct("SKU-1", "kuro-group");
    expect(product.product.sku).toBe("SKU-1");
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(`${API_ENDPOINTS.PUBLIC_PRODUCTS}/SKU-1`);
    expect(new Headers(fetchSpy.mock.calls[0]?.[1]?.headers).get("X-Company-Slug")).toBe(
      "kuro-group"
    );

    const post = await publicSeoApi.getBlogPost("hello-world", "kuro-group");
    expect(post.post.slug).toBe("hello-world");
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(`${API_ENDPOINTS.PUBLIC_BLOG}/hello-world`);

    const sitemap = await publicSeoApi.getSitemapData("kuro-group");
    expect(sitemap.product_skus).toHaveLength(1);
    expect(fetchSpy.mock.calls[2]?.[0]).toContain(API_ENDPOINTS.PUBLIC_SITEMAP_DATA);
  });

  it("calls customerPortalApi OTP & authenticated endpoints with Bearer token + X-Company-Slug", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse({
          status: "sent",
          email: "buyer@example.com",
          expires_in_seconds: 600,
          sandbox_otp_hint: "123456",
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          customer_token: "cust-tok-123",
          email: "buyer@example.com",
          company_slug: "kuro-group",
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse([
          {
            id: "ord-1",
            order_number: "ORD-1",
            branch_name: "HQ",
            status: "paid",
            payment_status: "succeeded",
            total_cents: 5000,
            refunded_cents: 0,
            currency: "USD",
            created_at: "2026-12-30T00:00:00Z",
            items: [],
            refunds: [],
          },
        ])
      )
      .mockResolvedValueOnce(
        mockJsonResponse([
          {
            id: "lu-1",
            record_code: "CERT-1",
            category: "warranty",
            subject_name: "Machine",
            status_badge: "verified",
            summary: "Valid",
            details: {},
            fee_cents: 500,
            unlocked_at: "2026-12-30T00:00:00Z",
            created_at: "2026-12-30T00:00:00Z",
          },
        ])
      );

    const requested = await customerPortalApi.requestCode("buyer@example.com", "kuro-group");
    expect(requested.status).toBe("sent");
    expect(requested.sandbox_otp_hint).toBe("123456");
    expect(requested.expires_in_seconds).toBe(600);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(API_ENDPOINTS.CUSTOMER_REQUEST_CODE);
    expect(new Headers(fetchSpy.mock.calls[0]?.[1]?.headers).get("X-Company-Slug")).toBe(
      "kuro-group"
    );

    const verified = await customerPortalApi.verifyCode(
      "buyer@example.com",
      "123456",
      "kuro-group"
    );
    expect(verified.customer_token).toBe("cust-tok-123");
    expect(verified.email).toBe("buyer@example.com");
    expect(verified.company_slug).toBe("kuro-group");
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(API_ENDPOINTS.CUSTOMER_VERIFY);

    const orders = await customerPortalApi.listOrders("cust-tok-123", "kuro-group");
    expect(orders).toHaveLength(1);
    const ordersHeaders = new Headers(fetchSpy.mock.calls[2]?.[1]?.headers);
    expect(ordersHeaders.get("Authorization")).toBe("Bearer cust-tok-123");
    expect(ordersHeaders.get("X-Company-Slug")).toBe("kuro-group");

    const lookups = await customerPortalApi.listLookups("cust-tok-123", "kuro-group");
    expect(lookups).toHaveLength(1);
    const lookupsHeaders = new Headers(fetchSpy.mock.calls[3]?.[1]?.headers);
    expect(lookupsHeaders.get("Authorization")).toBe("Bearer cust-tok-123");
    expect(lookupsHeaders.get("X-Company-Slug")).toBe("kuro-group");
  });

  it("throws ApiError preserving HTTP status on non-OK responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse({ detail: "Company is suspended" }, 404)
    );

    await expect(publicSeoApi.getSitemapData("suspended-co")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      message: "Company is suspended",
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse({ detail: "Expired token" }, 401)
    );
    try {
      await customerPortalApi.listOrders("bad-token", "kuro-group");
      expect.unreachable("Should have thrown ApiError");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(401);
      expect((err as ApiError).message).toBe("Expired token");
    }
  });

  it("reads X-Total-Count and falls back to items.length on commerceApi paged endpoints", async () => {
    const sampleOrder = {
      id: "ord-1",
      branch_id: "b-1",
      branch_name: "HQ",
      order_number: "ORD-1001",
      customer_email: "buyer@kuro.dev",
      customer_name: "Buyer",
      status: "paid",
      payment_status: "succeeded",
      total_cents: 10000,
      refunded_cents: 0,
      commission_cents: 100,
      currency: "USD",
      notes: "",
      created_at: "2026-12-30T00:00:00Z",
    };
    const sampleProduct = {
      id: "p-1",
      branch_id: "b-1",
      category_id: "cat-1",
      category_name: "Coffee",
      category_slug: "coffee",
      sku: "COF-1",
      name: "Espresso",
      description: "Rich roast",
      price_cents: 2500,
      currency: "USD",
      stock_qty: 10,
      image_url: "",
      is_active: true,
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleOrder], 200, { "X-Total-Count": "42" }))
      .mockResolvedValueOnce(mockJsonResponse([sampleProduct]));

    const ordersPaged = await commerceApi.listOrdersPaged("tok-1", {
      q: "ORD-1001",
      status: "paid",
      branchId: "b-1",
      page: 2,
      pageSize: 10,
    });
    expect(ordersPaged.total).toBe(42);
    expect(ordersPaged.items).toHaveLength(1);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_ORDERS}?q=ORD-1001&status=paid&branch_id=b-1&page=2&page_size=10`
    );

    const productsPaged = await commerceApi.listProductsPaged("tok-1", {
      q: "Espresso",
      page: 1,
      pageSize: 20,
    });
    expect(productsPaged.total).toBe(1);
    expect(productsPaged.items).toHaveLength(1);
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_PRODUCTS}?q=Espresso&page=1&page_size=20`
    );
  });
});

describe("domainApis PR #4 endpoints", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calls auditApi.listLogsPaged, auditApi.listOutbox, and auditApi.relayOutbox", async () => {
    const sampleLog = {
      id: "aud-1",
      branch_id: "b-1",
      branch_name: "HQ Flagship",
      actor_email: "owner@kuro.dev",
      actor_role: "company_owner",
      action: "order.refund",
      resource_type: "order",
      resource_id: "ord-1",
      metadata: { amount_cents: 5000 },
      created_at: "2026-12-30T04:00:00Z",
    };
    const sampleOutbox = {
      id: "ob-1",
      aggregate_type: "order",
      aggregate_id: "ord-1",
      event_type: "order.settled",
      payload: { order_id: "ord-1" },
      status: "pending",
      attempts: 0,
      max_attempts: 3,
      last_error: "",
      processed_at: null,
      created_at: "2026-12-30T05:00:00Z",
    };
    const relayResponse = {
      relayed_count: 1,
      failed_count: 0,
      dead_lettered_count: 0,
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleLog], 200, { "X-Total-Count": "27" }))
      .mockResolvedValueOnce(mockJsonResponse([sampleOutbox], 200, { "X-Total-Count": "9" }))
      .mockResolvedValueOnce(mockJsonResponse(relayResponse));

    const logsPaged = await auditApi.listLogsPaged("tok-1", {
      q: "ord-1",
      action: "order.refund",
      branchId: "b-1",
      page: 2,
      pageSize: 10,
    });
    expect(logsPaged.total).toBe(27);
    expect(logsPaged.items).toHaveLength(1);
    expect(logsPaged.items[0]?.action).toBe("order.refund");
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_AUDIT_LOGS}?q=ord-1&action=order.refund&branch_id=b-1&page=2&page_size=10`
    );

    const outboxPaged = await auditApi.listOutbox("tok-1", {
      status: "pending",
      page: 1,
      pageSize: 20,
    });
    expect(outboxPaged.total).toBe(9);
    expect(outboxPaged.items).toHaveLength(1);
    expect(outboxPaged.items[0]?.event_type).toBe("order.settled");
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_AUDIT_OUTBOX}?status=pending&page=1&page_size=20`
    );

    const relayed = await auditApi.relayOutbox("tok-1");
    expect(relayed).toEqual(relayResponse);
    expect(fetchSpy.mock.calls[2]?.[0]).toContain(API_ENDPOINTS.ADMIN_AUDIT_OUTBOX_RELAY);
    expect(fetchSpy.mock.calls[2]?.[1]?.method).toBe("POST");
  });

  it("falls back to items.length when X-Total-Count is absent on auditApi paged calls", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([]))
      .mockResolvedValueOnce(mockJsonResponse([]));

    const logs = await auditApi.listLogsPaged("tok-1");
    expect(logs.total).toBe(0);
    expect(logs.items).toEqual([]);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(API_ENDPOINTS.ADMIN_AUDIT_LOGS);

    const outbox = await auditApi.listOutbox("tok-1");
    expect(outbox.total).toBe(0);
    expect(outbox.items).toEqual([]);
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(API_ENDPOINTS.ADMIN_AUDIT_OUTBOX);
  });

  it("calls platformApi.migrationsStatus and platformApi.runMigrations", async () => {
    const statusPayload = {
      latest_control_version: "0002_control",
      latest_company_version: "0002_company",
      total_control_migrations: 2,
      total_company_migrations: 2,
      schemas: [
        {
          target_schema: "company_kuro_group",
          company_slug: "kuro-group",
          status: "up_to_date",
          applied_count: 2,
          expected_count: 2,
          latest_version: "0002_company",
          up_to_date: true,
          last_applied_at: "2026-12-30T00:00:00Z",
        },
      ],
    };
    const runPayload = { applied_count: 1, schemas_updated: ["company_volt_labs"] };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse(statusPayload))
      .mockResolvedValueOnce(mockJsonResponse(runPayload));

    const status = await platformApi.migrationsStatus("tok-platform");
    expect(status.schemas).toHaveLength(1);
    expect(status.schemas[0]?.up_to_date).toBe(true);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(API_ENDPOINTS.PLATFORM_MIGRATIONS_STATUS);

    const runRes = await platformApi.runMigrations("tok-platform");
    expect(runRes).toEqual(runPayload);
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(API_ENDPOINTS.PLATFORM_MIGRATIONS_RUN);
    expect(fetchSpy.mock.calls[1]?.[1]?.method).toBe("POST");
  });

  it("calls jobsApi.downloadExportBlob via httpRequestBlob and handles errors with ApiError", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response("order_number,total_cents\nORD-1,1000\n", {
          status: 200,
          headers: { "content-type": "text/csv" },
        })
      )
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Export job-missing not found" }, 404))
      .mockResolvedValueOnce(new Response("Service Unavailable", { status: 503 }));

    const blob = await jobsApi.downloadExportBlob("tok-1", "kuro-group", "job-1");
    expect(blob.type).toContain("text/csv");
    expect(await blob.text()).toContain("ORD-1,1000");
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_JOBS}/job-1/download`);
    expect(fetchSpy.mock.calls[0]?.[1]?.headers).toEqual({
      Authorization: "Bearer tok-1",
      "X-Company-Slug": "kuro-group",
      "X-Request-ID": expect.any(String),
    });

    await expect(
      jobsApi.downloadExportBlob("tok-1", "kuro-group", "job-missing")
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      message: "Export job-missing not found",
    });

    await expect(
      jobsApi.downloadExportBlob("tok-1", "kuro-group", "job-err")
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 503,
      message: "HTTP 503",
    });
  });

  it("omits X-Company-Slug on empty companySlug in httpRequestRaw and URI-encodes periodMonth in unlockPeriod", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("<html>ok</html>", { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await billingApi.fetchPrintableInvoiceHtml("tok-1", "", "inv-1");
    expect(fetchSpy.mock.calls[0]?.[1]?.headers).toEqual({
      Authorization: "Bearer tok-1",
      "X-Request-ID": expect.any(String),
    });

    await accountingApi.unlockPeriod("tok-1", "2026/12?foo=bar");
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_ACCOUNTING_PERIOD_LOCKS}/2026%2F12%3Ffoo%3Dbar`
    );
    expect(fetchSpy.mock.calls[1]?.[1]?.method).toBe("DELETE");
  });

  it("supports Phase 2 getById endpoints, Idempotency-Key forwarding, and version_lock updates", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse({
          id: "b-1",
          code: "HQ",
          name: "Saigon HQ",
          city: "HCMC",
          address: "D1",
          manager_name: "Minh",
          is_headquarters: true,
          is_active: true,
          version_lock: 2,
          created_at: "2026-12-30T00:00:00Z",
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          user_id: "u-1",
          email: "seller@kuro.dev",
          full_name: "Seller",
          role: "seller",
          branch_id: "b-1",
          branch_name: "Saigon HQ",
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          id: "ord-1",
          branch_id: "b-1",
          branch_name: "Saigon HQ",
          order_number: "ORD-1",
          customer_email: "a@b.com",
          customer_name: "Alice",
          status: "paid",
          payment_status: "succeeded",
          total_cents: 5000,
          commission_cents: 50,
          currency: "USD",
          notes: "",
          version_lock: 3,
          created_at: "2026-12-30T00:00:00Z",
          items: [{ sku: "SKU-1", product_name: "Coat", quantity: 1, unit_price_cents: 5000 }],
          refunds: [],
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          id: "post-1",
          slug: "story",
          title: "Story",
          excerpt: "Ex",
          content_md: "Body",
          seo_title: "Story",
          seo_description: "Ex",
          cover_image_url: "/images/blog-retail.svg",
          author_name: "Admin",
          is_published: true,
          version_lock: 4,
          published_at: "2026-12-30T00:00:00Z",
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          id: "rec-1",
          record_code: "CERT-1",
          category: "warranty",
          subject_name: "Coat",
          status_badge: "verified",
          summary: "Valid",
          details: {},
          query_fee_cents: 500,
          version_lock: 2,
          created_at: "2026-12-30T00:00:00Z",
        })
      )
      .mockResolvedValueOnce(mockJsonResponse({ id: "b-2" }))
      .mockResolvedValueOnce(mockJsonResponse({ id: "ord-1", status: "shipped", version_lock: 4 }))
      .mockResolvedValueOnce(mockJsonResponse({ id: "c-1", status: "suspended", version_lock: 2 }));

    const branch = await branchesApi.getById("tok-1", "b-1");
    expect(branch.version_lock).toBe(2);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_BRANCHES}/b-1`);

    const member = await teamApi.getById("tok-1", "u-1");
    expect(member.email).toBe("seller@kuro.dev");
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_TEAM}/u-1`);

    const order = await commerceApi.getOrderById("tok-1", "ord-1");
    expect(order.version_lock).toBe(3);
    expect(order.items).toHaveLength(1);
    expect(fetchSpy.mock.calls[2]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_ORDERS}/ord-1`);

    const post = await blogApi.getPostById("tok-1", "post-1");
    expect(post.cover_image_url).toBe("/images/blog-retail.svg");
    expect(post.version_lock).toBe(4);
    expect(fetchSpy.mock.calls[3]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_BLOG}/post-1`);

    const rec = await lookupApi.getRecordById("tok-1", "rec-1");
    expect(rec.version_lock).toBe(2);
    expect(fetchSpy.mock.calls[4]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_LOOKUP_RECORDS}/rec-1`);

    await branchesApi.create(
      "tok-1",
      { code: "DN", name: "Da Nang", city: "Da Nang", address: "D1", manager_name: "An" },
      "idem-branch-001"
    );
    expect(new Headers(fetchSpy.mock.calls[5]?.[1]?.headers).get("Idempotency-Key")).toBe(
      "idem-branch-001"
    );

    await commerceApi.updateOrderStatus("tok-1", "ord-1", "shipped", 3);
    expect(fetchSpy.mock.calls[6]?.[1]?.body).toBe(
      JSON.stringify({ status: "shipped", version_lock: 3 })
    );

    await platformApi.updateCompanyStatus("tok-1", "c-1", "suspended", 1);
    expect(fetchSpy.mock.calls[7]?.[1]?.body).toBe(
      JSON.stringify({ status: "suspended", version_lock: 1 })
    );
  });

  it("calls commerceApi.getCategoryById, commerceApi.getProductById, and hrmApi.getEmployeeById", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse({
          id: "cat-1",
          name: "Outerwear",
          slug: "outerwear",
          description: "Coats & jackets",
          icon: "shirt",
          sort_order: 1,
          is_visible: true,
          version_lock: 2,
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          id: "prod-1",
          branch_id: "b-1",
          category_id: "cat-1",
          category_name: "Outerwear",
          category_slug: "outerwear",
          sku: "KURO-COAT-01",
          name: "Kuro Trench Coat",
          description: "Water-resistant trench",
          price_cents: 22000,
          currency: "USD",
          stock_qty: 12,
          image_url: "/images/product-coat.svg",
          is_active: true,
          version_lock: 3,
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          id: "emp-1",
          branch_id: "b-1",
          branch_name: "Saigon HQ",
          employee_code: "EMP-001",
          full_name: "An Nguyen",
          email: "an@kuro.dev",
          department: "Retail",
          job_title: "Store Manager",
          monthly_salary_cents: 280000,
          status: "active",
          version_lock: 5,
          hired_at: "2026-01-15T00:00:00Z",
        })
      );

    const category = await commerceApi.getCategoryById("tok-1", "cat-1");
    expect(category.slug).toBe("outerwear");
    expect(category.version_lock).toBe(2);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_CATEGORIES}/cat-1`);

    const product = await commerceApi.getProductById("tok-1", "prod-1");
    expect(product.sku).toBe("KURO-COAT-01");
    expect(product.version_lock).toBe(3);
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_PRODUCTS}/prod-1`);

    const employee = await hrmApi.getEmployeeById("tok-1", "emp-1");
    expect(employee.employee_code).toBe("EMP-001");
    expect(employee.version_lock).toBe(5);
    expect(fetchSpy.mock.calls[2]?.[0]).toContain(`${API_ENDPOINTS.ADMIN_HRM_EMPLOYEES}/emp-1`);
  });

  it("supports Phase 4A X-Auth-Realm login header and modular billing / retention endpoints", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse({
          access_token: "jwt-1",
          token_type: "bearer",
          user: {
            id: "u-1",
            email: "owner@kuro.dev",
            full_name: "Kuro Owner",
            is_platform_admin: false,
            realm: "tenant",
            memberships: { "kuro-group": { role: "company_owner", branch_id: null } },
          },
        })
      )
      .mockResolvedValueOnce(mockJsonResponse({ status: "active" }))
      .mockResolvedValueOnce(mockJsonResponse({ status: "pending_deletion" }))
      .mockResolvedValueOnce(mockJsonResponse({ status: "active" }))
      .mockResolvedValueOnce(mockJsonResponse({ status: "pending_deletion" }))
      .mockResolvedValueOnce(mockJsonResponse({ status: "active" }));

    const loginRes = await authApi.login("owner@kuro.dev", "DemoPass123!", "tenant");
    expect(loginRes.user.realm).toBe("tenant");
    expect(new Headers(fetchSpy.mock.calls[0]?.[1]?.headers).get("X-Auth-Realm")).toBe("tenant");

    await billingApi.subscribeModule("tok-1", "hrm", "mod-hrm-key");
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_BILLING_MODULES}/hrm/subscribe`
    );
    expect(new Headers(fetchSpy.mock.calls[1]?.[1]?.headers).get("Idempotency-Key")).toBe(
      "mod-hrm-key"
    );

    await billingApi.cancelModule("tok-1", "hrm");
    expect(fetchSpy.mock.calls[2]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_BILLING_MODULES}/hrm/cancel`
    );

    await billingApi.restoreModule("tok-1", "hrm");
    expect(fetchSpy.mock.calls[3]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_BILLING_MODULES}/hrm/restore`
    );

    await billingApi.cancelPlan("tok-1");
    expect(fetchSpy.mock.calls[4]?.[0]).toContain(API_ENDPOINTS.ADMIN_BILLING_PLAN_CANCEL);

    await billingApi.restorePlan("tok-1");
    expect(fetchSpy.mock.calls[5]?.[0]).toContain(API_ENDPOINTS.ADMIN_BILLING_PLAN_RESTORE);
  });
});
