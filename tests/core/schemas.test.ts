import { describe, expect, it } from "vitest";
import {
  AccountingPeriodLockSchema,
  AuditLogSchema,
  BranchInventorySchema,
  CommissionInvoiceSchema,
  CustomerOrderSchema,
  CustomerOtpRequestResponseSchema,
  CustomerOtpVerifyResponseSchema,
  CustomerUnlockedLookupSchema,
  FinancialStatementsSchema,
  IsolationProofSchema,
  LookupAdminRecordSchema,
  MigrationSchemaStatusSchema,
  OrderDetailSchema,
  OrderRefundSchema,
  OrderSchema,
  OutboxEventSchema,
  OutboxRelayResponseSchema,
  PayrollRunSchema,
  PlanSchema,
  PlatformMigrationsStatusSchema,
  ProductSchema,
  PublicBlogDetailSchema,
  PublicProductDetailSchema,
  SitemapDataSchema,
  StockTransferSchema,
  TeamMemberSchema,
  UserInfoSchema,
} from "~/core/schemas";

describe("Zod core contract schemas", () => {
  it("validates a modular SaaS user payload and rejects malformed ones", () => {
    const ok = UserInfoSchema.parse({
      id: "u1",
      email: "platform@nexus.dev",
      full_name: "Platform Operator",
      is_platform_admin: true,
      memberships: { "kuro-group": { role: "company_owner", branch_id: null } },
    });
    expect(ok.is_platform_admin).toBe(true);
    expect(() => UserInfoSchema.parse({ id: 123 })).toThrow();
  });

  it("validates 1% monthly commission invoice schema", () => {
    const inv = CommissionInvoiceSchema.parse({
      id: "inv-1",
      invoice_number: "INV-1PCT-KURO-202612",
      company_id: "c1",
      billing_month: "2026-12",
      due_date: "2027-01-01",
      gross_sales_cents: 100000,
      refunds_cents: 20000,
      net_sales_cents: 80000,
      commission_rate_bps: 100,
      commission_due_cents: 800,
      status: "issued",
      branch_breakdown: [
        { branch_id: "b1", branch_name: "HQ", net_sales_cents: 80000, commission_cents: 800 },
      ],
      paid_at: null,
    });
    expect(inv.commission_due_cents).toBe(800);
  });

  it("validates 3-layer company isolation proof contract", () => {
    const parsed = IsolationProofSchema.parse({
      verified_at: "2026-12-30T00:00:00Z",
      layer_1_schema: {
        schema_name: "company_kuro_group",
        active_search_path: "company_kuro_group, public",
        passed: true,
      },
      layer_2_db_role: {
        current_user: "app_runtime",
        rolsuper: false,
        rolbypassrls: false,
        passed: true,
      },
      layer_3_force_rls: {
        active_company_id: "c1",
        tables: [{ table_name: "branches", rls_enabled: true, rls_forced: true }],
        all_tables_forced: true,
        own_company_visible_branches: 2,
        spoofed_company_visible_branches: 0,
        cross_company_write_blocked: true,
        passed: true,
      },
    });
    expect(parsed.layer_3_force_rls.spoofed_company_visible_branches).toBe(0);
  });

  it("validates TeamMemberSchema with defaults and rejects invalid payloads", () => {
    const withDefaultActive = TeamMemberSchema.parse({
      user_id: "u-2",
      email: "seller@kuro.dev",
      full_name: "Kuro Seller",
      role: "seller",
      branch_id: "b-1",
      branch_name: "District 1 Flagship",
    });
    expect(withDefaultActive.is_active).toBe(true);
    expect(withDefaultActive.branch_id).toBe("b-1");

    const allBranchesOwner = TeamMemberSchema.parse({
      user_id: "u-1",
      email: "owner@kuro.dev",
      full_name: "Kuro Owner",
      role: "company_owner",
      branch_id: null,
      branch_name: null,
      is_active: false,
    });
    expect(allBranchesOwner.branch_id).toBeNull();
    expect(allBranchesOwner.is_active).toBe(false);

    expect(() =>
      TeamMemberSchema.parse({
        user_id: "u-3",
        email: "bad@kuro.dev",
        full_name: 123,
        role: "seller",
        branch_id: null,
        branch_name: null,
      })
    ).toThrow();
    expect(() => TeamMemberSchema.parse({ email: "missing-fields@kuro.dev" })).toThrow();
  });

  it("validates LookupAdminRecordSchema and rejects malformed records", () => {
    const record = LookupAdminRecordSchema.parse({
      id: "lr-1",
      record_code: "CERT-2026-001",
      category: "warranty",
      subject_name: "Kuro Espresso Machine Pro",
      status_badge: "verified",
      summary: "24-month official warranty active",
      details: { serial: "SN-9981", coverage: "full" },
      query_fee_cents: 500,
      created_at: "2026-12-30T00:00:00Z",
    });
    expect(record.record_code).toBe("CERT-2026-001");
    expect(record.query_fee_cents).toBe(500);
    expect(record.details).toEqual({ serial: "SN-9981", coverage: "full" });

    expect(() =>
      LookupAdminRecordSchema.parse({
        id: "lr-2",
        record_code: "CERT-BAD",
        category: "warranty",
        subject_name: "Broken Fee",
        status_badge: "verified",
        summary: "Invalid fee type",
        details: {},
        query_fee_cents: "500",
        created_at: "2026-12-30T00:00:00Z",
      })
    ).toThrow();
    expect(() => LookupAdminRecordSchema.parse({ id: "lr-3" })).toThrow();
  });

  it("validates OrderSchema refunded_cents default and OrderRefundSchema", () => {
    const orderWithoutRefund = OrderSchema.parse({
      id: "ord-1",
      branch_id: "b-1",
      branch_name: "HQ",
      order_number: "ORD-1001",
      customer_email: "buyer@kuro.dev",
      customer_name: "Buyer",
      status: "paid",
      payment_status: "succeeded",
      total_cents: 25000,
      commission_cents: 250,
      currency: "USD",
      notes: "",
      created_at: "2026-12-30T00:00:00Z",
    });
    expect(orderWithoutRefund.refunded_cents).toBe(0);

    const refund = OrderRefundSchema.parse({
      id: "ref-1",
      order_id: "ord-1",
      branch_id: "b-1",
      amount_cents: 10000,
      commission_reversal_cents: 100,
      reason: "Damaged item",
      restock_items: true,
      refunded_by_email: "owner@kuro.dev",
      created_at: "2026-12-30T01:00:00Z",
    });
    expect(refund.amount_cents).toBe(10000);
    expect(refund.commission_reversal_cents).toBe(100);
    expect(refund.restock_items).toBe(true);

    expect(() =>
      OrderRefundSchema.parse({
        id: "ref-bad",
        order_id: "ord-1",
        amount_cents: "10000",
      })
    ).toThrow();
  });

  it("validates PayrollRunSchema with default entry_number and rejects malformed payloads", () => {
    const run = PayrollRunSchema.parse({
      id: "pr-1",
      branch_id: "b-1",
      branch_name: "District 1 Flagship",
      pay_month: "2026-12",
      employee_count: 5,
      total_salary_cents: 750000,
      journal_entry_id: "je-99",
      status: "posted",
      run_by_email: "owner@kuro.dev",
      created_at: "2026-12-30T02:00:00Z",
    });
    expect(run.entry_number).toBe("");
    expect(run.employee_count).toBe(5);
    expect(run.total_salary_cents).toBe(750000);

    const runWithEntry = PayrollRunSchema.parse({
      ...run,
      entry_number: "JE-2026-0042",
    });
    expect(runWithEntry.entry_number).toBe("JE-2026-0042");

    expect(() =>
      PayrollRunSchema.parse({
        id: "pr-bad",
        pay_month: "2026-12",
        employee_count: "five",
      })
    ).toThrow();
  });

  it("validates FinancialStatementsSchema for P&L and Balance Sheet", () => {
    const statements = FinancialStatementsSchema.parse({
      branch_id: null,
      date_from: "2026-12-01",
      date_to: "2026-12-31",
      profit_and_loss: {
        revenue_accounts: [
          {
            code: "4000",
            name: "Product Sales Revenue",
            account_type: "revenue",
            debit_cents: 0,
            credit_cents: 100000,
            balance_cents: 100000,
          },
        ],
        expense_accounts: [
          {
            code: "5000",
            name: "Payroll Expense",
            account_type: "expense",
            debit_cents: 40000,
            credit_cents: 0,
            balance_cents: 40000,
          },
        ],
        total_revenue_cents: 100000,
        total_expense_cents: 40000,
        net_income_cents: 60000,
      },
      balance_sheet: {
        asset_accounts: [
          {
            code: "1000",
            name: "Cash",
            account_type: "asset",
            debit_cents: 100000,
            credit_cents: 40000,
            balance_cents: 60000,
          },
        ],
        liability_accounts: [],
        equity_accounts: [],
        total_assets_cents: 60000,
        total_liabilities_cents: 0,
        total_equity_cents: 0,
        net_income_cents: 60000,
        total_equity_plus_net_income_cents: 60000,
        balanced: true,
      },
    });
    expect(statements.profit_and_loss.net_income_cents).toBe(60000);
    expect(statements.balance_sheet.balanced).toBe(true);
    expect(statements.branch_id).toBeNull();

    expect(() =>
      FinancialStatementsSchema.parse({
        branch_id: null,
        profit_and_loss: {},
      })
    ).toThrow();
  });

  it("validates AccountingPeriodLockSchema and rejects malformed payloads", () => {
    const lock = AccountingPeriodLockSchema.parse({
      id: "lock-1",
      period_month: "2026-12",
      locked_by_email: "accountant@kuro.dev",
      locked_at: "2026-12-31T23:59:00Z",
    });
    expect(lock.period_month).toBe("2026-12");
    expect(lock.locked_by_email).toBe("accountant@kuro.dev");

    expect(() => AccountingPeriodLockSchema.parse({ period_month: 202612 })).toThrow();
  });

  it("validates BranchInventorySchema and StockTransferSchema", () => {
    const inv = BranchInventorySchema.parse({
      id: "inv-1",
      branch_id: "b-1",
      branch_name: "HQ Flagship",
      branch_code: "HQ",
      product_id: "p-1",
      sku: "KURO-ESP-01",
      product_name: "Kuro Espresso Roast",
      stock_qty: 42,
      updated_at: "2026-12-30T00:00:00Z",
    });
    expect(inv.stock_qty).toBe(42);
    expect(inv.branch_code).toBe("HQ");
    expect(() => BranchInventorySchema.parse({ id: "inv-bad", stock_qty: "42" })).toThrow();

    const transfer = StockTransferSchema.parse({
      id: "tr-1",
      product_id: "p-1",
      sku: "KURO-ESP-01",
      product_name: "Kuro Espresso Roast",
      from_branch_id: "b-1",
      from_branch_name: "HQ Flagship",
      to_branch_id: "b-2",
      to_branch_name: "District 3 Store",
      quantity: 10,
      notes: "Restock weekend",
      transferred_by_email: "owner@kuro.dev",
      created_at: "2026-12-30T01:00:00Z",
    });
    expect(transfer.quantity).toBe(10);
    expect(transfer.to_branch_name).toBe("District 3 Store");
    expect(() => StockTransferSchema.parse({ id: "tr-bad", quantity: "ten" })).toThrow();
  });

  it("validates PublicProductDetailSchema, PublicBlogDetailSchema, and SitemapDataSchema", () => {
    const company = {
      id: "c-1",
      slug: "kuro-group",
      name: "Kuro Commerce Group",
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
      brand_name: "Kuro Commerce Group",
      tagline: "Flagship enterprise storefront",
      accent_color: "#C2410C",
      surface_theme: "warm",
      seo_title: "Kuro SEO Title",
      seo_description: "Kuro SEO Desc",
      seo_keywords: "kuro, fashion",
      header_menu: [],
      homepage_blocks: [],
      sidebar_items: [],
      dashboard_panels: [],
      updated_at: "2026-12-30T00:00:00Z",
    };

    const prodDetail = PublicProductDetailSchema.parse({
      company,
      ui_config: uiConfig,
      product: {
        id: "p-1",
        branch_id: "b-1",
        category_id: "cat-1",
        category_name: "Apparel",
        category_slug: "apparel",
        sku: "KURO-TEE-01",
        name: "Kuro Heavyweight Tee",
        description: "100% organic cotton",
        price_cents: 4900,
        currency: "USD",
        stock_qty: 25,
        image_url: "https://example.com/tee.jpg",
        is_active: true,
      },
      branch_stock: [
        { branch_id: "b-1", branch_name: "HQ", city: "Ho Chi Minh City", stock_qty: 25 },
      ],
    });
    expect(prodDetail.product.sku).toBe("KURO-TEE-01");
    expect(prodDetail.branch_stock[0]?.stock_qty).toBe(25);
    expect(() => PublicProductDetailSchema.parse({ company, branch_stock: [] })).toThrow();

    const blogDetail = PublicBlogDetailSchema.parse({
      company,
      ui_config: uiConfig,
      post: {
        id: "post-1",
        slug: "autumn-collection",
        title: "Autumn Collection Launch",
        excerpt: "Introducing our new seasonal line.",
        content_md: "# Autumn Collection",
        seo_title: "Autumn Collection — Kuro",
        seo_description: "Read about the Autumn Collection.",
        author_name: "Kuro Editorial",
        is_published: true,
        published_at: "2026-12-30T00:00:00Z",
      },
    });
    expect(blogDetail.post.slug).toBe("autumn-collection");
    expect(() => PublicBlogDetailSchema.parse({ company, ui_config: uiConfig })).toThrow();

    const sitemap = SitemapDataSchema.parse({
      company_slug: "kuro-group",
      brand_name: "Kuro Commerce Group",
      updated_at: "2026-12-30T00:00:00Z",
      product_skus: [{ sku: "KURO-TEE-01", updated_at: "2026-12-30T00:00:00Z" }],
      blog_slugs: [{ slug: "autumn-collection", published_at: "2026-12-30T00:00:00Z" }],
    });
    expect(sitemap.product_skus).toHaveLength(1);
    expect(sitemap.blog_slugs).toHaveLength(1);
    expect(() => SitemapDataSchema.parse({ company_slug: "kuro-group" })).toThrow();
  });

  it("validates CustomerOrderSchema and CustomerUnlockedLookupSchema", () => {
    const order = CustomerOrderSchema.parse({
      id: "ord-1",
      order_number: "ORD-2026-001",
      branch_name: "HQ Flagship",
      status: "paid",
      payment_status: "succeeded",
      total_cents: 12000,
      refunded_cents: 2000,
      currency: "USD",
      created_at: "2026-12-30T00:00:00Z",
      items: [
        {
          sku: "KURO-TEE-01",
          product_name: "Kuro Heavyweight Tee",
          quantity: 2,
          unit_price_cents: 6000,
        },
      ],
      refunds: [
        {
          amount_cents: 2000,
          reason: "Partial goodwill credit",
          created_at: "2026-12-30T02:00:00Z",
        },
      ],
    });
    expect(order.items[0]?.sku).toBe("KURO-TEE-01");
    expect(order.refunds[0]?.amount_cents).toBe(2000);
    expect(() => CustomerOrderSchema.parse({ id: "ord-bad", items: "none" })).toThrow();

    const lookup = CustomerUnlockedLookupSchema.parse({
      id: "lu-1",
      record_code: "CERT-2026-001",
      category: "warranty",
      subject_name: "Kuro Espresso Machine",
      status_badge: "verified",
      summary: "Active 24-month warranty",
      details: { serial: "SN-1001" },
      fee_cents: 500,
      unlocked_at: "2026-12-30T03:00:00Z",
      created_at: "2026-12-29T00:00:00Z",
    });
    expect(lookup.fee_cents).toBe(500);
    expect(lookup.unlocked_at).toBe("2026-12-30T03:00:00Z");

    const pendingLookup = CustomerUnlockedLookupSchema.parse({
      ...lookup,
      unlocked_at: null,
    });
    expect(pendingLookup.unlocked_at).toBeNull();
    expect(() => CustomerUnlockedLookupSchema.parse({ id: "lu-bad", fee_cents: "500" })).toThrow();
  });

  it("validates CustomerOtpRequestResponseSchema and CustomerOtpVerifyResponseSchema", () => {
    const reqWithHint = CustomerOtpRequestResponseSchema.parse({
      status: "sent",
      email: "buyer@example.com",
      expires_in_seconds: 600,
      sandbox_otp_hint: "482910",
    });
    expect(reqWithHint.sandbox_otp_hint).toBe("482910");
    expect(reqWithHint.expires_in_seconds).toBe(600);

    const reqWithoutHint = CustomerOtpRequestResponseSchema.parse({
      status: "sent",
      email: "buyer@example.com",
      expires_in_seconds: 600,
    });
    expect(reqWithoutHint.sandbox_otp_hint).toBeUndefined();
    expect(() => CustomerOtpRequestResponseSchema.parse({ sent: true })).toThrow();

    const verified = CustomerOtpVerifyResponseSchema.parse({
      customer_token: "cust-jwt-123",
      email: "buyer@example.com",
      company_slug: "kuro-group",
    });
    expect(verified.customer_token).toBe("cust-jwt-123");
    expect(verified.company_slug).toBe("kuro-group");
    expect(() =>
      CustomerOtpVerifyResponseSchema.parse({
        access_token: "wrong-key",
        customer_email: "buyer@example.com",
      })
    ).toThrow();
  });

  it("validates AuditLogSchema with default branch_name and rejects malformed payloads", () => {
    const logWithDefaultBranchName = AuditLogSchema.parse({
      id: "aud-1",
      branch_id: "b-1",
      actor_email: "owner@kuro.dev",
      actor_role: "company_owner",
      action: "order.refund",
      resource_type: "order",
      resource_id: "ord-1",
      metadata: { amount_cents: 5000, reason: "Damaged" },
      created_at: "2026-12-30T04:00:00Z",
    });
    expect(logWithDefaultBranchName.branch_name).toBeNull();
    expect(logWithDefaultBranchName.metadata).toEqual({ amount_cents: 5000, reason: "Damaged" });

    const companyWideLog = AuditLogSchema.parse({
      id: "aud-2",
      branch_id: null,
      branch_name: "HQ Flagship",
      actor_email: "owner@kuro.dev",
      actor_role: "company_owner",
      action: "team.invite",
      resource_type: "user",
      resource_id: "u-9",
      metadata: {},
      created_at: "2026-12-30T04:05:00Z",
    });
    expect(companyWideLog.branch_id).toBeNull();
    expect(companyWideLog.branch_name).toBe("HQ Flagship");

    expect(() =>
      AuditLogSchema.parse({
        id: "aud-bad",
        action: "order.refund",
        metadata: "not-an-object",
      })
    ).toThrow();
  });

  it("validates OutboxEventSchema and OutboxRelayResponseSchema", () => {
    const pendingEvent = OutboxEventSchema.parse({
      id: "ob-1",
      aggregate_type: "order",
      aggregate_id: "ord-1",
      event_type: "order.settled",
      payload: { order_number: "ORD-1001", total_cents: 12000 },
      status: "pending",
      attempts: 0,
      max_attempts: 3,
      last_error: "",
      processed_at: null,
      created_at: "2026-12-30T05:00:00Z",
    });
    expect(pendingEvent.processed_at).toBeNull();
    expect(pendingEvent.attempts).toBe(0);

    const relayedEvent = OutboxEventSchema.parse({
      ...pendingEvent,
      status: "relayed",
      attempts: 1,
      processed_at: "2026-12-30T05:01:00Z",
    });
    expect(relayedEvent.processed_at).toBe("2026-12-30T05:01:00Z");

    expect(() =>
      OutboxEventSchema.parse({
        id: "ob-bad",
        attempts: "one",
      })
    ).toThrow();

    const relayRes = OutboxRelayResponseSchema.parse({
      relayed_count: 4,
      failed_count: 1,
      dead_lettered_count: 0,
    });
    expect(relayRes.relayed_count).toBe(4);
    expect(relayRes.failed_count).toBe(1);
    expect(relayRes.dead_lettered_count).toBe(0);

    expect(() =>
      OutboxRelayResponseSchema.parse({
        relayed_count: "4",
        failed_count: 0,
        dead_lettered_count: 0,
      })
    ).toThrow();
  });

  it("validates MigrationSchemaStatusSchema and PlatformMigrationsStatusSchema", () => {
    const schemaStatus = MigrationSchemaStatusSchema.parse({
      target_schema: "company_kuro_group",
      company_slug: "kuro-group",
      status: "up_to_date",
      applied_count: 2,
      expected_count: 2,
      latest_version: "0002_pr4_audit_outbox",
      up_to_date: true,
      last_applied_at: "2026-12-30T00:00:00Z",
    });
    expect(schemaStatus.up_to_date).toBe(true);
    expect(schemaStatus.company_slug).toBe("kuro-group");

    const controlSchemaPending = MigrationSchemaStatusSchema.parse({
      target_schema: "public",
      company_slug: null,
      status: "pending",
      applied_count: 1,
      expected_count: 2,
      latest_version: null,
      up_to_date: false,
      last_applied_at: null,
    });
    expect(controlSchemaPending.company_slug).toBeNull();
    expect(controlSchemaPending.up_to_date).toBe(false);

    const status = PlatformMigrationsStatusSchema.parse({
      latest_control_version: "0002_control_migrations",
      latest_company_version: "0002_pr4_audit_outbox",
      total_control_migrations: 2,
      total_company_migrations: 2,
      schemas: [controlSchemaPending, schemaStatus],
    });
    expect(status.schemas).toHaveLength(2);
    expect(status.total_company_migrations).toBe(2);

    expect(() =>
      PlatformMigrationsStatusSchema.parse({
        latest_control_version: "0002",
        schemas: "invalid",
      })
    ).toThrow();
  });

  it("defaults version_lock to 1 and validates OrderDetailSchema + nullable image URLs", () => {
    const product = ProductSchema.parse({
      id: "p-1",
      branch_id: null,
      category_id: null,
      category_name: null,
      category_slug: null,
      sku: "KURO-01",
      name: "Coat",
      description: "Wool coat",
      price_cents: 15000,
      currency: "USD",
      stock_qty: 8,
      image_url: null,
      is_active: true,
    });
    expect(product.version_lock).toBe(1);
    expect(product.image_url).toBeNull();

    const orderDetail = OrderDetailSchema.parse({
      id: "ord-1",
      branch_id: "b-1",
      branch_name: "HQ",
      order_number: "ORD-1",
      customer_email: "buyer@kuro.dev",
      customer_name: "Buyer",
      status: "paid",
      payment_status: "succeeded",
      total_cents: 15000,
      commission_cents: 150,
      currency: "USD",
      notes: "",
      version_lock: 3,
      created_at: "2026-12-30T00:00:00Z",
      items: [
        {
          id: "oi-1",
          product_id: null,
          sku: "DELETED-SKU-1",
          product_name: "Archived Coat",
          quantity: 1,
          unit_price_cents: 15000,
        },
      ],
    });
    expect(orderDetail.version_lock).toBe(3);
    expect(orderDetail.items).toHaveLength(1);
    expect(orderDetail.items[0]?.product_id).toBeNull();
    expect(orderDetail.refunds).toEqual([]);

    const plan = PlanSchema.parse({
      code: "pro",
      name: "Pro",
      monthly_price_cents: 9900,
      commission_rate_bps: 100,
      max_branches: 10,
      included_modules: ["commerce"],
      description: "Pro plan",
    });
    expect(plan.version_lock).toBe(1);
  });
});
