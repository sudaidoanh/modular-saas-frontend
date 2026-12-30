import { afterEach, describe, expect, it, vi } from "vitest";
import { accountingApi, billingApi, commerceApi, hrmApi, platformApi } from "~/core/api/domainApis";
import { API_ENDPOINTS } from "~/core/constants";

function mockJsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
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
