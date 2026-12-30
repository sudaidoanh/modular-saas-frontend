import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { BlogPost, DashboardResponse } from "~/core/schemas";
import { BlogAdminView } from "~/domains/blog/BlogAdminView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockListAdmin = vi.fn();
const mockCreatePost = vi.fn();
const mockUpdatePost = vi.fn();
const mockDeletePost = vi.fn();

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
  blogApi: {
    listAdmin: (...args: unknown[]) => mockListAdmin(...args),
    createPost: (...args: unknown[]) => mockCreatePost(...args),
    updatePost: (...args: unknown[]) => mockUpdatePost(...args),
    deletePost: (...args: unknown[]) => mockDeletePost(...args),
  },
}));

const SAMPLE_POSTS: BlogPost[] = [
  {
    id: "post-1",
    slug: "arabica-harvest-2026",
    title: "Arabica Harvest 2026",
    excerpt: "Highland roast notes",
    content_md: "# Arabica\nFresh lot arrived.",
    seo_title: "Arabica Harvest 2026",
    seo_description: "Highland roast notes",
    author_name: "Kuro Editorial",
    is_published: true,
    version_lock: 1,
    published_at: "2026-05-01T00:00:00Z",
  },
  {
    id: "post-2",
    slug: "upcoming-tasting-menu",
    title: "Upcoming Tasting Menu",
    excerpt: "Draft tasting flight",
    content_md: "## Draft\nWIP notes.",
    seo_title: "Upcoming Tasting Menu",
    seo_description: "Draft tasting flight",
    author_name: "Kuro Editorial",
    is_published: false,
    version_lock: 1,
    published_at: "2026-05-02T00:00:00Z",
  },
];

const BASE_DASHBOARD: DashboardResponse = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "coffee",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    max_branches: 20,
    enabled_modules: ["commerce", "blog"],
  },
  branches: [],
  metrics: {},
  billing_summary: {
    current_billing_month: "2026-12",
    next_settlement_date: "2027-01-01",
    estimated_1pct_fee_cents: 0,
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
    permissions: [PERMISSIONS.BLOG_WRITE],
  },
};

describe("BlogAdminView", () => {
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
    mockListAdmin.mockResolvedValue(SAMPLE_POSTS);
    mockCreatePost.mockResolvedValue({ id: "post-new" });
    mockUpdatePost.mockResolvedValue({ status: "updated" });
    mockDeletePost.mockResolvedValue({ status: "deleted" });
  });

  it("renders Published and Draft status badges for each article", async () => {
    render(
      <LocaleProvider>
        <BlogAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Arabica Harvest 2026")).toBeInTheDocument();
    expect(screen.getByTestId("blog-status-post-1")).toHaveTextContent("Published");
    expect(screen.getByTestId("blog-status-post-2")).toHaveTextContent("Draft");
  });

  it("supports inline edit and save for a post card, and cancel without calling update", async () => {
    render(
      <LocaleProvider>
        <BlogAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Arabica Harvest 2026")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("edit-post-post-1"));
    expect(screen.getByLabelText("Edit title for arabica-harvest-2026")).toHaveValue(
      "Arabica Harvest 2026"
    );
    expect(screen.getByLabelText("Edit excerpt for arabica-harvest-2026")).toHaveValue(
      "Highland roast notes"
    );
    expect(screen.getByLabelText("Edit content_md for arabica-harvest-2026")).toHaveValue(
      "# Arabica\nFresh lot arrived."
    );
    expect(screen.getByLabelText("Published status for arabica-harvest-2026")).toBeChecked();

    fireEvent.click(screen.getByTestId("cancel-post-post-1"));
    expect(mockUpdatePost).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("edit-post-post-1"));
    fireEvent.change(screen.getByLabelText("Edit title for arabica-harvest-2026"), {
      target: { value: "Arabica Harvest 2026 (Updated)" },
    });
    fireEvent.change(screen.getByLabelText("Edit excerpt for arabica-harvest-2026"), {
      target: { value: "Updated highland notes" },
    });
    fireEvent.change(screen.getByLabelText("Edit content_md for arabica-harvest-2026"), {
      target: { value: "# Updated\nNew tasting profile." },
    });
    fireEvent.click(screen.getByLabelText("Published status for arabica-harvest-2026"));
    fireEvent.click(screen.getByTestId("save-post-post-1"));

    await waitFor(() => {
      expect(mockUpdatePost).toHaveBeenCalledWith("test-jwt-token", "post-1", {
        title: "Arabica Harvest 2026 (Updated)",
        excerpt: "Updated highland notes",
        content_md: "# Updated\nNew tasting profile.",
        is_published: false,
      });
    });
    await waitFor(() => {
      expect(mockListAdmin).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("deletes an article and reloads list and dashboard", async () => {
    render(
      <LocaleProvider>
        <BlogAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Arabica Harvest 2026")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("delete-post-post-1"));

    await waitFor(() => {
      expect(mockDeletePost).toHaveBeenCalledWith("test-jwt-token", "post-1");
    });
    await waitFor(() => {
      expect(mockListAdmin).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("hides Create, Edit, and Delete controls when user lacks blog:write", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          email: "viewer@kuro.dev",
          full_name: "Viewer",
          role: "customer_service",
          branch_scope_id: null,
          permissions: [],
        },
      },
      reloadDashboard: mockReloadDashboard,
    });

    render(
      <LocaleProvider>
        <BlogAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Arabica Harvest 2026")).toBeInTheDocument();
    expect(screen.queryByTestId("edit-post-post-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("delete-post-post-1")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Article Title")).not.toBeInTheDocument();
  });
});
