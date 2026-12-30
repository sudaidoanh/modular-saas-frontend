import { describe, expect, it } from "vitest";
import {
  AccountingPeriodLockSchema,
  CommissionInvoiceSchema,
  FinancialStatementsSchema,
  IsolationProofSchema,
  LookupAdminRecordSchema,
  OrderRefundSchema,
  OrderSchema,
  PayrollRunSchema,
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
});
