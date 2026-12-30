import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import { IsolationProofCard } from "~/domains/isolation/IsolationProofView";

describe("IsolationProofCard", () => {
  it("renders all 3 PostgreSQL isolation layers and FORCED RLS tables", () => {
    render(
      <LocaleProvider>
        <IsolationProofCard
          proof={{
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
              active_company_id: "111",
              tables: [
                { table_name: "branches", rls_enabled: true, rls_forced: true },
                { table_name: "journal_entries", rls_enabled: true, rls_forced: true },
              ],
              all_tables_forced: true,
              own_company_visible_branches: 2,
              spoofed_company_visible_branches: 0,
              cross_company_write_blocked: true,
              passed: true,
            },
          }}
        />
      </LocaleProvider>
    );

    expect(screen.getByText("company_kuro_group")).toBeInTheDocument();
    expect(screen.getByText("app_runtime")).toBeInTheDocument();
    expect(screen.getByText("0 rows")).toBeInTheDocument();
    expect(screen.getAllByText("FORCE RLS")).toHaveLength(2);
  });
});
