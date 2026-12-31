import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { CURATED_IMAGES, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { BlogPost, DashboardResponse } from "~/core/schemas";
import { BlogAdminView } from "~/domains/blog/BlogAdminView";
import { BlogPostDetailView } from "~/domains/blog/BlogPostDetailView";
import { BlogPostFormView } from "~/domains/blog/BlogPostFormView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockNavigate = vi.fn();
const mockListAdmin = vi.fn();
const mockListAdminPaginated = vi.fn();
const mockGetPostById = vi.fn();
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
    useNavigate: () => mockNavigate,
  };
});

vi.mock("~/core/api/domainApis", async () => {
  const actualErrors =
    await vi.importActual<typeof import("~/core/api/errors.api")>("~/core/api/errors.api");
  return {
    ...actualErrors,
    blogApi: {
      listAdmin: (...args: unknown[]) => mockListAdmin(...args),
      listAdminPaginated: (...args: unknown[]) => mockListAdminPaginated(...args),
      getPostById: (...args: unknown[]) => mockGetPostById(...args),
      createPost: (...args: unknown[]) => mockCreatePost(...args),
      updatePost: (...args: unknown[]) => mockUpdatePost(...args),
      deletePost: (...args: unknown[]) => mockDeletePost(...args),
    },
  };
});

const SAMPLE_POSTS: BlogPost[] = [
  {
    id: "post-1",
    slug: "arabica-harvest-2026",
    title: "Arabica Harvest 2026",
    excerpt: "Highland roast notes",
    content_md: "# Arabica\nFresh lot arrived.",
    seo_title: "Arabica Harvest 2026",
    seo_description: "Highland roast notes",
    cover_image_url: CURATED_IMAGES.BLOG_RETAIL,
    author_name: "Kuro Editorial",
    is_published: true,
    translations: {},
    version_lock: 2,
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
    cover_image_url: null,
    author_name: "Kuro Editorial",
    is_published: false,
    translations: {},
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
    module_discount_pct: 30,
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
    permissions: [PERMISSIONS.BLOG_WRITE],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

describe("BlogAdminView & Dedicated Detail/Form Views", () => {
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
    mockListAdminPaginated.mockResolvedValue({
      items: SAMPLE_POSTS,
      total: SAMPLE_POSTS.length,
    });
    mockGetPostById.mockResolvedValue(SAMPLE_POSTS[0]);
    mockCreatePost.mockResolvedValue({ id: "post-new" });
    mockUpdatePost.mockResolvedValue({ status: "updated" });
    mockDeletePost.mockResolvedValue({ status: "deleted" });
  });

  it("renders a read-only blog posts table with thumbnails, badges, version, and dedicated links", async () => {
    const { container } = render(
      <MemoryRouter>
        <LocaleProvider>
          <BlogAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Arabica Harvest 2026")).toBeInTheDocument();
    const tbody = container.querySelector("tbody");
    expect(tbody).not.toBeNull();
    expect(tbody?.querySelectorAll("form, input, select, textarea")).toHaveLength(0);
    expect(screen.getByTestId("pagination-bar")).toBeInTheDocument();

    const thumb = screen.getByAltText("Arabica Harvest 2026");
    expect(thumb).toHaveAttribute("src", CURATED_IMAGES.BLOG_RETAIL);
    expect(screen.getByTestId("blog-status-post-1")).toHaveTextContent("Published");
    expect(screen.getByTestId("blog-status-post-2")).toHaveTextContent("Draft");
    expect(screen.getByTestId("blog-version-post-1")).toHaveTextContent("v2");

    expect(screen.getByTestId("new-post-link")).toHaveAttribute("href", "/admin/blog/new");
    expect(screen.getByTestId("view-post-post-1")).toHaveAttribute("href", "/admin/blog/post-1");
    expect(screen.getByTestId("edit-post-post-1")).toHaveAttribute(
      "href",
      "/admin/blog/post-1/edit"
    );
  });

  it("gates post deletion behind ConfirmDangerModal", async () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <BlogAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Arabica Harvest 2026")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("delete-post-post-1"));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockDeletePost).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockDeletePost).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("delete-post-post-1"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockDeletePost).toHaveBeenCalledWith("test-jwt-token", "post-1");
      expect(mockListAdminPaginated).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("hides Create, Edit, and Delete controls without blog:write while keeping Detail link", async () => {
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
      <MemoryRouter>
        <LocaleProvider>
          <BlogAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Arabica Harvest 2026")).toBeInTheDocument();
    expect(screen.getByTestId("view-post-post-1")).toBeInTheDocument();
    expect(screen.queryByTestId("new-post-link")).not.toBeInTheDocument();
    expect(screen.queryByTestId("edit-post-post-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("delete-post-post-1")).not.toBeInTheDocument();
  });

  it("creates a blog post with cover image preset preview and Idempotency-Key", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/blog/new"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/blog/new" element={<BlogPostFormView mode="create" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Hardware Roaster Notes" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Hardware Craft" }));
    expect(screen.getByTestId("blog-cover-preview")).toHaveAttribute(
      "src",
      CURATED_IMAGES.BLOG_HARDWARE
    );

    fireEvent.change(screen.getByLabelText("Excerpt"), {
      target: { value: "Precision drum roasting" },
    });
    fireEvent.change(screen.getByLabelText("Content (Markdown)"), {
      target: { value: "# Roasting\nDetails here." },
    });
    fireEvent.click(screen.getByTestId("submit-blog-form"));

    await waitFor(() => {
      expect(mockCreatePost).toHaveBeenCalledWith(
        "test-jwt-token",
        expect.objectContaining({
          slug: "hardware-roaster-notes",
          title: "Hardware Roaster Notes",
          cover_image_url: CURATED_IMAGES.BLOG_HARDWARE,
          excerpt: "Precision drum roasting",
          content_md: "# Roasting\nDetails here.",
          is_published: true,
        }),
        expect.stringMatching(/^blog-create-/)
      );
      expect(mockNavigate).toHaveBeenCalledWith("/admin/blog");
    });
  });

  it("edits a blog post with version_lock and shows StaleVersionBanner on 409 Conflict", async () => {
    mockUpdatePost.mockRejectedValueOnce(new ApiError("Version conflict", 409));

    render(
      <MemoryRouter initialEntries={["/admin/blog/post-1/edit"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/blog/:id/edit" element={<BlogPostFormView mode="edit" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByLabelText("Title")).toHaveValue("Arabica Harvest 2026");
    expect(screen.getByTestId("blog-form-version")).toHaveTextContent("v2");

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Arabica Harvest 2026 (Updated)" },
    });
    fireEvent.click(screen.getByTestId("submit-blog-form"));

    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
    expect(mockUpdatePost).toHaveBeenCalledWith(
      "test-jwt-token",
      "post-1",
      expect.objectContaining({ title: "Arabica Harvest 2026 (Updated)", version_lock: 2 })
    );

    mockGetPostById.mockResolvedValueOnce({ ...SAMPLE_POSTS[0], version_lock: 3 });
    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));
    await waitFor(() => {
      expect(screen.getByTestId("blog-form-version")).toHaveTextContent("v3");
    });
  });

  it("renders BlogPostDetailView with cover banner and deletes via ConfirmDangerModal", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/blog/post-1"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/blog/:id" element={<BlogPostDetailView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Arabica Harvest 2026" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("blog-detail-cover")).toHaveAttribute(
      "src",
      CURATED_IMAGES.BLOG_RETAIL
    );
    expect(screen.getByTestId("blog-detail-version")).toHaveTextContent("v2");
    expect(screen.getByTestId("detail-edit-post")).toHaveAttribute(
      "href",
      "/admin/blog/post-1/edit"
    );

    fireEvent.click(screen.getByTestId("detail-delete-post"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockDeletePost).toHaveBeenCalledWith("test-jwt-token", "post-1");
      expect(mockNavigate).toHaveBeenCalledWith("/admin/blog");
    });
  });

  it("falls back to safe cover image and rejects unsafe coverImageUrl on submit across admin blog views", async () => {
    const unsafePost: BlogPost = {
      ...SAMPLE_POSTS[0],
      id: "post-unsafe",
      title: "Unsafe Cover Post",
      cover_image_url: "javascript:alert(1)",
    };
    mockListAdminPaginated.mockResolvedValueOnce({ items: [unsafePost], total: 1 });

    const { unmount } = render(
      <MemoryRouter>
        <LocaleProvider>
          <BlogAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText("Unsafe Cover Post")).toBeInTheDocument();
    expect(screen.getByAltText("Unsafe Cover Post")).toHaveAttribute(
      "src",
      CURATED_IMAGES.BLOG_RETAIL
    );
    unmount();

    mockGetPostById.mockResolvedValueOnce({
      ...unsafePost,
      cover_image_url: "data:image/svg+xml,<svg/>",
    });
    const detail = render(
      <MemoryRouter initialEntries={["/admin/blog/post-unsafe"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/blog/:id" element={<BlogPostDetailView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(await screen.findByRole("heading", { name: "Unsafe Cover Post" })).toBeInTheDocument();
    expect(screen.getByTestId("blog-detail-cover")).toHaveAttribute(
      "src",
      CURATED_IMAGES.BLOG_RETAIL
    );
    detail.unmount();

    render(
      <MemoryRouter initialEntries={["/admin/blog/new"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/blog/new" element={<BlogPostFormView mode="create" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Safe Check" } });
    fireEvent.change(screen.getByLabelText("Cover Image URL"), {
      target: { value: "//evil.com/pwn.png" },
    });
    expect(screen.getByTestId("blog-cover-preview")).toHaveAttribute(
      "src",
      CURATED_IMAGES.BLOG_RETAIL
    );
    fireEvent.change(screen.getByLabelText("Excerpt"), { target: { value: "Excerpt" } });
    fireEvent.change(screen.getByLabelText("Content (Markdown)"), { target: { value: "Body" } });
    fireEvent.click(screen.getByTestId("submit-blog-form"));

    expect(await screen.findByTestId("blog-cover-url-error")).toBeInTheDocument();
    expect(mockCreatePost).not.toHaveBeenCalled();
  });
});
