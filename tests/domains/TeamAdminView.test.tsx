import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse, TeamMember } from "~/core/schemas";
import { TeamAdminView } from "~/domains/team/TeamAdminView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockTeamList = vi.fn();
const mockTeamInvite = vi.fn();
const mockTeamUpdate = vi.fn();
const mockTeamRemove = vi.fn();
const mockChangePassword = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("react-router", async () => {
  const actual = await vi.importActual<typeof import("react-router")>("react-router");
  return {
    ...actual,
    useOutletContext: () => mockUseOutletContext(),
  };
});

vi.mock("~/core/api/domainApis", () => ({
  teamApi: {
    list: (...args: unknown[]) => mockTeamList(...args),
    invite: (...args: unknown[]) => mockTeamInvite(...args),
    update: (...args: unknown[]) => mockTeamUpdate(...args),
    remove: (...args: unknown[]) => mockTeamRemove(...args),
  },
  authApi: {
    changePassword: (...args: unknown[]) => mockChangePassword(...args),
  },
}));

const BASE_DASHBOARD: DashboardResponse = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "coffee",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    max_branches: 20,
    enabled_modules: ["commerce", "accounting", "hrm"],
  },
  branches: [
    {
      id: "branch-hq",
      code: "HQ-01",
      name: "Saigon HQ",
      city: "Ho Chi Minh City",
      address: "123 Nguyen Hue",
      manager_name: "Minh Tran",
      is_headquarters: true,
      is_active: true,
      version_lock: 1,
      created_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "branch-hn",
      code: "HN-02",
      name: "Hanoi Flagship",
      city: "Hanoi",
      address: "45 Trang Tien",
      manager_name: "Linh Pham",
      is_headquarters: false,
      is_active: true,
      version_lock: 1,
      created_at: "2026-02-01T00:00:00Z",
    },
  ],
  metrics: {},
  billing_summary: {
    current_billing_month: "2026-12",
    next_settlement_date: "2027-01-01",
    estimated_1pct_fee_cents: 1200,
    unpaid_invoices: 0,
  },
  cloud: {
    provider: "local",
    secret_metadata: {},
  },
  ui_config: {
    company_id: "comp-1",
    slug: "kuro-group",
    industry: "coffee",
    schema_name: "company_kuro_group",
    brand_name: "Kuro Group",
    tagline: "Specialty Coffee",
    accent_color: "#0F766E",
    surface_theme: "light",
    seo_title: "Kuro Group",
    seo_description: "Coffee",
    seo_keywords: "coffee",
    header_menu: [],
    homepage_blocks: [],
    sidebar_items: [],
    dashboard_panels: [],
    version_lock: 1,
    updated_at: "2026-01-01T00:00:00Z",
  },
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.TEAM_MANAGE, PERMISSIONS.BRANCHES_MANAGE],
  },
};

const SAMPLE_MEMBERS: TeamMember[] = [
  {
    user_id: "user-owner",
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_id: null,
    branch_name: null,
    is_active: true,
  },
  {
    user_id: "user-mgr",
    email: "manager@kuro.dev",
    full_name: "Linh Pham",
    role: "branch_manager",
    branch_id: "branch-hn",
    branch_name: "Hanoi Flagship",
    is_active: true,
  },
];

describe("TeamAdminView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      token: "test-jwt-token",
      user: {
        id: "user-owner",
        email: "owner@kuro.dev",
        full_name: "Kuro Owner",
        is_platform_admin: false,
        memberships: { "kuro-group": { role: "company_owner", branch_id: null } },
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    mockUseOutletContext.mockReturnValue({
      dashboard: BASE_DASHBOARD,
      reloadDashboard: vi.fn().mockResolvedValue(undefined),
    });
    mockTeamList.mockResolvedValue(SAMPLE_MEMBERS);
    mockTeamInvite.mockResolvedValue({ user_id: "user-new" });
    mockTeamUpdate.mockResolvedValue({ status: "updated" });
    mockTeamRemove.mockResolvedValue({ status: "removed" });
    mockChangePassword.mockResolvedValue({ status: "password_changed" });
  });

  it("renders invited member name, role, and branch scope badge", async () => {
    render(
      <LocaleProvider>
        <TeamAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Linh Pham")).toBeInTheDocument();
    expect(screen.getByText("manager@kuro.dev")).toBeInTheDocument();
    expect(screen.getByTestId("member-role-badge-user-mgr")).toHaveTextContent("branch_manager");
    expect(screen.getByTestId("member-scope-badge-user-mgr")).toHaveTextContent("Hanoi Flagship");
    expect(screen.getByTestId("member-scope-badge-user-owner")).toHaveTextContent(
      "All Branches (Company-Wide)"
    );

    const selfRevokeBtn = screen.getByTestId("revoke-member-user-owner");
    expect(selfRevokeBtn).toBeDisabled();
    const otherRevokeBtn = screen.getByTestId("revoke-member-user-mgr");
    expect(otherRevokeBtn).toBeEnabled();
  });

  it("submitting the invite form invokes teamApi.invite with exact payload", async () => {
    render(
      <LocaleProvider>
        <TeamAdminView />
      </LocaleProvider>
    );

    await screen.findByText("Linh Pham");

    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "An Nguyen" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "an@kuro.dev" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "SecurePass123!" },
    });
    fireEvent.change(screen.getByLabelText("Role"), {
      target: { value: "seller" },
    });
    fireEvent.change(screen.getByLabelText("Branch Scope"), {
      target: { value: "branch-hn" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Invite Team Member" }));

    await waitFor(() => {
      expect(mockTeamInvite).toHaveBeenCalledWith("test-jwt-token", {
        full_name: "An Nguyen",
        email: "an@kuro.dev",
        password: "SecurePass123!",
        role: "seller",
        branch_id: "branch-hn",
      });
    });
  });

  it("clears branch scope back to All Branches by sending clear_branch_scope: true", async () => {
    render(
      <LocaleProvider>
        <TeamAdminView />
      </LocaleProvider>
    );

    await screen.findByText("Linh Pham");

    fireEvent.change(screen.getByLabelText("Branch scope for Linh Pham"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByTestId("save-member-user-mgr"));

    await waitFor(() => {
      expect(mockTeamUpdate).toHaveBeenCalledWith("test-jwt-token", "user-mgr", {
        role: "branch_manager",
        branch_id: null,
        clear_branch_scope: true,
      });
    });
    expect(await screen.findByText("Save: manager@kuro.dev")).toBeInTheDocument();
  });

  it("allows any authenticated user to submit Change Password and shows read-only notice without team:manage", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          email: "seller@kuro.dev",
          full_name: "Branch Seller",
          role: "seller",
          branch_scope_id: "branch-hn",
          permissions: [],
        },
      },
      reloadDashboard: vi.fn().mockResolvedValue(undefined),
    });

    render(
      <LocaleProvider>
        <TeamAdminView />
      </LocaleProvider>
    );

    expect(mockTeamList).not.toHaveBeenCalled();
    expect(screen.getByText(/read-only/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Current Password"), {
      target: { value: "OldPass123!" },
    });
    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "NewPass456!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update Password" }));

    await waitFor(() => {
      expect(mockChangePassword).toHaveBeenCalledWith("test-jwt-token", {
        current_password: "OldPass123!",
        new_password: "NewPass456!",
      });
    });
  });
});
