import { describe, expect, it } from "vitest";
import { CommissionInvoiceSchema, IsolationProofSchema, UserInfoSchema } from "~/core/schemas";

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
});
