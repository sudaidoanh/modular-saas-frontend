import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("checkout", "routes/checkout.tsx"),
  route("my-portal", "routes/my-portal.tsx"),
  route("products/:sku", "routes/products.$sku.tsx"),
  route("blog/:slug", "routes/blog.$slug.tsx"),
  route("sitemap.xml", "routes/sitemap[.]xml.tsx"),
  route("robots.txt", "routes/robots[.]txt.tsx"),
  route("admin", "routes/admin.layout.tsx", [
    index("routes/admin.dashboard.tsx"),
    route("branches", "routes/admin.branches.tsx"),
    route("team", "routes/admin.team.tsx"),
    route("billing", "routes/admin.billing.tsx"),
    route("catalog", "routes/admin.catalog.tsx"),
    route("inventory", "routes/admin.inventory.tsx"),
    route("orders", "routes/admin.orders.tsx"),
    route("accounting", "routes/admin.accounting.tsx"),
    route("hrm", "routes/admin.hrm.tsx"),
    route("lookup", "routes/admin.lookup.tsx"),
    route("blog", "routes/admin.blog.tsx"),
    route("builder", "routes/admin.builder.tsx"),
    route("jobs", "routes/admin.jobs.tsx"),
    route("isolation", "routes/admin.isolation.tsx"),
    route("audit", "routes/admin.audit.tsx"),
  ]),
] satisfies RouteConfig;
