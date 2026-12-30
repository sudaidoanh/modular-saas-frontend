import { describe, expect, it } from "vitest";
import {
  CommissionInvoiceSchema,
  IsolationProofSchema,
  LookupAdminRecordSchema,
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
});
