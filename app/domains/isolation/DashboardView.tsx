import { Link, useOutletContext } from "react-router";
import { Cloud, Receipt, ShieldCheck } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationDictionary } from "~/core/i18n/types";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "./AdminShellView";

const PANEL_TITLE_KEYS: Record<string, keyof TranslationDictionary> = {
  revenue: "dashboardPanelRevenue",
  commission: "dashboardPanelCommission",
  billing: "dashboardPanelCommission",
  branches: "dashboardPanelBranches",
  accounting: "dashboardPanelAccounting",
};

export function DashboardView() {
  const { dashboard } = useOutletContext<AdminOutletContext>();
  const { locale, t } = useLocale();
  const { metrics, ui_config, actor, cloud, billing_summary, company } = dashboard;
  const enabledPanels = ui_config.dashboard_panels.filter((p) => p.enabled);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            {ui_config.brand_name} — {t.dashboardTitle}
          </h1>
          <p className="text-xs text-stone-500">{t.dashboardSubtitle}</p>
        </div>
        <Link
          to={APP_ROUTES.ADMIN_BILLING}
          className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-medium text-teal-900 hover:bg-teal-100"
        >
          <Receipt className="h-4 w-4 shrink-0" />
          <span>
            {t.dashboardFeeLabel}:{" "}
            <strong>{formatMoney(billing_summary.estimated_1pct_fee_cents)}</strong> (
            {t.dashboardNextDueLabel}: {billing_summary.next_settlement_date})
          </span>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {enabledPanels.map((panel) => {
          const titleKey = PANEL_TITLE_KEYS[panel.id];
          const panelTitle =
            locale === "vi" && titleKey
              ? t[titleKey]
              : panel.title || (titleKey ? t[titleKey] : panel.id);
          let value = "";
          let sub = "";
          if (panel.id === "revenue") {
            value = formatMoney(metrics.revenue_cents || 0);
            sub = `${metrics.paid_order_count || 0} ${t.dashboardSubPaidOrders} · ${metrics.journal_entries || 0} ${t.dashboardSubJournals}`;
          } else if (panel.id === "commission" || panel.id === "billing") {
            value = formatMoney(billing_summary.estimated_1pct_fee_cents);
            sub = `${billing_summary.unpaid_invoices} ${t.dashboardSubUnpaid} · ${t.dashboardNextDueLabel} ${billing_summary.next_settlement_date}`;
          } else if (panel.id === "branches") {
            value = `${metrics.branch_count || dashboard.branches.length} / ${company.max_branches}`;
            sub = `${metrics.employee_count || 0} ${t.dashboardSubStaff} · ${metrics.product_count || 0} ${t.dashboardSubSkus}`;
          } else if (panel.id === "accounting") {
            value = String(metrics.journal_entries || 0);
            sub = `${metrics.blog_posts || 0} ${t.dashboardSubPosts} · ${metrics.lookup_records || 0} ${t.dashboardSubLookups}`;
          } else {
            value = cloud.provider;
            sub = `${metrics.blog_posts || 0} ${t.dashboardSubPosts} · ${metrics.lookup_records || 0} ${t.dashboardSubLookups}`;
          }
          return (
            <div
              key={panel.id}
              data-testid={`dashboard-panel-${panel.id}`}
              className="rounded-xl border border-stone-200 bg-white p-4"
            >
              <p className="text-xs font-medium text-stone-500">{panelTitle}</p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900">{value}</p>
              <p className="mt-1 text-xs text-stone-500">{sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-semibold text-stone-900">
              {t.rbacPermissionsTitle} ({actor.role})
            </h2>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {actor.permissions.map((perm) => (
              <span
                key={perm}
                className="rounded-md border border-stone-200 bg-stone-50 px-2 py-1 font-mono text-[11px] text-stone-700"
              >
                {perm}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-semibold text-stone-900">{t.cloudMetadataTitle}</h2>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-stone-900 p-3 font-mono text-xs text-stone-200">
            {JSON.stringify(cloud, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
