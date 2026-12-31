import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse, TeamMember } from "~/core/schemas";
import { TeamAdminView } from "~/domains/team/TeamAdminView";
import { TeamInviteView } from "~/domains/team/TeamInviteView";
import { TeamMemberEditView } from "~/domains/team/TeamMemberEditView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockNavigate = vi.fn();
const mockTeamList = vi.fn();
const mockTeamListPaginated = vi.fn();
const mockTeamGetById = vi.fn();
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
    useNavigate: () => mockNavigate,
  };
});

vi.mock("~/core/api/domainApis", async () => {
  const actualErrors =
    await vi.importActual<typeof import("~/core/api/errors.api")>("~/core/api/errors.api");
  return {
    ...actualErrors,
    teamApi: {
      list: (...args: unknown[]) => mockTeamList(...args),
      listPaginated: (...args: unknown[]) => mockTeamListPaginated(...args),
      getById: (...args: unknown[]) => mockTeamGetById(...args),
      invite: (...args: unknown[]) => mockTeamInvite(...args),
      update: (...args: unknown[]) => mockTeamUpdate(...args),
      remove: (...args: unknown[]) => mockTeamRemove(...args),
    },
    authApi: {
      changePassword: (...args: unknown[]) => mockChangePassword(...args),
    },
  };
});

const BASE_DASHBOARD: DashboardResponse = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "coffee",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    max_branches: 20,
    module_discount_pct: 30,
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
      description: "",
      translations: {},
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
      description: "",
      translations: {},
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
    show_storefront_sidebar: true,
    storefront_sidebar: [],
    custom_pages: [],
    home_featured_limit: 4,
    home_blog_limit: 3,
    home_lookup_limit: 3,
    dashboard_panels: [],
    translations: {},
    version_lock: 1,
    updated_at: "2026-01-01T00:00:00Z",
  },
  retention_notices: [],
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.TEAM_MANAGE, PERMISSIONS.BRANCHES_MANAGE],
    is_temp_maintenance: false,
    expires_at: null,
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

describe("TeamAdminView & Dedicated Invite/Edit Views", () => {
  const mockReloadDashboard = vi.fn().mockResolvedValue(undefined);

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
      reloadDashboard: mockReloadDashboard,
    });
    mockTeamList.mockResolvedValue(SAMPLE_MEMBERS);
    mockTeamListPaginated.mockResolvedValue({
      items: SAMPLE_MEMBERS,
      total: SAMPLE_MEMBERS.length,
    });
    mockTeamGetById.mockResolvedValue(SAMPLE_MEMBERS[1]);
    mockTeamInvite.mockResolvedValue({ user_id: "user-new" });
    mockTeamUpdate.mockResolvedValue({ status: "updated" });
    mockTeamRemove.mockResolvedValue({ status: "removed" });
    mockChangePassword.mockResolvedValue({ status: "password_changed" });
  });

  it("renders a read-only team table with zero inline selects/inputs, badges, totalMembers header count, and dedicated links", async () => {
    mockTeamListPaginated.mockResolvedValueOnce({
      items: SAMPLE_MEMBERS,
      total: 25,
    });

    const { container } = render(
      <MemoryRouter>
        <LocaleProvider>
          <TeamAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Linh Pham")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Team Members & Branch Scope \(25\)/i })
    ).toBeInTheDocument();
    const tbody = container.querySelector("tbody");
    expect(tbody).not.toBeNull();
    expect(tbody?.querySelectorAll("input, select, form")).toHaveLength(0);

    expect(screen.getByText("manager@kuro.dev")).toBeInTheDocument();
    expect(screen.getByTestId("member-role-badge-user-mgr")).toHaveTextContent("Branch Manager");
    expect(screen.getByTestId("member-scope-badge-user-mgr")).toHaveTextContent("Hanoi Flagship");
    expect(screen.getByTestId("member-scope-badge-user-owner")).toHaveTextContent(
      "All Branches (Company-Wide)"
    );

    expect(screen.getByTestId("invite-member-link")).toHaveAttribute("href", "/admin/team/invite");
    expect(screen.getByTestId("edit-member-user-mgr")).toHaveAttribute(
      "href",
      "/admin/team/user-mgr/edit"
    );

    expect(screen.getByTestId("revoke-member-user-owner")).toBeDisabled();
    expect(screen.getByTestId("revoke-member-user-mgr")).toBeEnabled();
  });

  it("gates member revocation behind ConfirmDangerModal", async () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <TeamAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    await screen.findByText("Linh Pham");
    fireEvent.click(screen.getByTestId("revoke-member-user-mgr"));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockTeamRemove).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockTeamRemove).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("revoke-member-user-mgr"));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Revoke Access" })
    );

    await waitFor(() => {
      expect(mockTeamRemove).toHaveBeenCalledWith("test-jwt-token", "user-mgr");
      expect(mockTeamListPaginated).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("invites a member on /admin/team/invite with Idempotency-Key reused across transient retry", async () => {
    mockTeamInvite
      .mockRejectedValueOnce(new Error("Temporary network timeout"))
      .mockResolvedValueOnce({ user_id: "user-new" });

    render(
      <MemoryRouter initialEntries={["/admin/team/invite"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/team/invite" element={<TeamInviteView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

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

    fireEvent.click(screen.getByTestId("submit-team-invite"));
    expect(await screen.findByText("Temporary network timeout")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("submit-team-invite"));
    await waitFor(() => {
      expect(mockTeamInvite).toHaveBeenCalledTimes(2);
      expect(mockNavigate).toHaveBeenCalledWith("/admin/team");
    });

    const firstKey = mockTeamInvite.mock.calls[0]?.[2];
    const secondKey = mockTeamInvite.mock.calls[1]?.[2];
    expect(firstKey).toMatch(/^team-invite-/);
    expect(secondKey).toBe(firstKey);
    expect(mockTeamInvite).toHaveBeenLastCalledWith(
      "test-jwt-token",
      {
        full_name: "An Nguyen",
        email: "an@kuro.dev",
        password: "SecurePass123!",
        role: "seller",
        branch_id: "branch-hn",
      },
      firstKey
    );
  });

  it("edits a team member on /admin/team/:memberId/edit and sends clear_branch_scope: true", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/team/user-mgr/edit"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/team/:memberId/edit" element={<TeamMemberEditView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Linh Pham")).toBeInTheDocument();
    expect(mockTeamGetById).toHaveBeenCalledWith("test-jwt-token", "user-mgr");

    fireEvent.change(screen.getByLabelText("Branch Scope"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByTestId("submit-team-member-edit"));

    await waitFor(() => {
      expect(mockTeamUpdate).toHaveBeenCalledWith("test-jwt-token", "user-mgr", {
        role: "branch_manager",
        branch_id: null,
        clear_branch_scope: true,
      });
      expect(mockNavigate).toHaveBeenCalledWith("/admin/team");
    });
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
      reloadDashboard: mockReloadDashboard,
    });

    render(
      <MemoryRouter>
        <LocaleProvider>
          <TeamAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(mockTeamListPaginated).not.toHaveBeenCalled();
    expect(screen.queryByTestId("invite-member-link")).not.toBeInTheDocument();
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
