import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { Check, Plus, Save, Search, Trash2 } from "lucide-react";
import { isConflictError, portalApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { DashboardPanel, HomepageBlock, MenuLink, SidebarItem } from "~/core/schemas";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function LayoutBuilderView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canEdit = dashboard.actor.permissions.includes(PERMISSIONS.LAYOUT_WRITE);
  const ui = dashboard.ui_config;

  const [brandName, setBrandName] = useState(ui.brand_name);
  const [tagline, setTagline] = useState(ui.tagline);
  const [accentColor, setAccentColor] = useState(ui.accent_color);
  const [seoTitle, setSeoTitle] = useState(ui.seo_title);
  const [seoDescription, setSeoDescription] = useState(ui.seo_description);
  const [seoKeywords, setSeoKeywords] = useState(ui.seo_keywords);
  const [menu, setMenu] = useState<MenuLink[]>(ui.header_menu);
  const [blocks, setBlocks] = useState<HomepageBlock[]>(ui.homepage_blocks);
  const [sidebar, setSidebar] = useState<SidebarItem[]>(ui.sidebar_items);
  const [panels, setPanels] = useState<DashboardPanel[]>(ui.dashboard_panels);
  const [saving, setSaving] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  useEffect(() => {
    setBrandName(ui.brand_name);
    setTagline(ui.tagline);
    setAccentColor(ui.accent_color);
    setSeoTitle(ui.seo_title);
    setSeoDescription(ui.seo_description);
    setSeoKeywords(ui.seo_keywords);
    setMenu(ui.header_menu);
    setBlocks(ui.homepage_blocks);
    setSidebar(ui.sidebar_items);
    setPanels(ui.dashboard_panels);
  }, [ui]);

  async function handleReload() {
    setReloading(true);
    setError("");
    try {
      await reloadDashboard();
      setStaleConflict(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Reload failed");
    } finally {
      setReloading(false);
    }
  }

  async function handleSave() {
    if (!token) return;
    setSaving(true);
    setSavedMsg("");
    setError("");
    setStaleConflict(false);
    try {
      await portalApi.updateLayout(token, {
        brand_name: brandName,
        tagline,
        accent_color: accentColor,
        surface_theme: ui.surface_theme,
        seo_title: seoTitle,
        seo_description: seoDescription,
        seo_keywords: seoKeywords,
        header_menu: menu,
        homepage_blocks: blocks,
        sidebar_items: sidebar,
        dashboard_panels: panels,
        version_lock: ui.version_lock,
      });
      await reloadDashboard();
      setSavedMsg("Saved! Storefront UI, SSR SEO meta tags, sidebar, and panels updated.");
    } catch (e: unknown) {
      if (isConflictError(e)) {
        setStaleConflict(true);
      } else {
        setError(e instanceof Error ? e.message : "Save failed");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.builderTitle}</h1>
          <p className="text-xs text-stone-500">{t.builderSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="layout-version-lock"
            className="rounded-lg bg-teal-50 px-3 py-1.5 font-mono text-xs font-semibold text-teal-800"
          >
            {t.versionLockLabel}: v{ui.version_lock}
          </span>
          {canEdit && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? t.saving : t.saveConfig}
            </button>
          )}
        </div>
      </div>

      {staleConflict && <StaleVersionBanner onReload={handleReload} reloading={reloading} />}

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <Check className="h-4 w-4" /> {savedMsg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-stone-900">{t.companyNameLabel}</h2>
          <input
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
          />
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
          />
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="h-8 w-12 cursor-pointer rounded border"
            />
            <span className="font-mono text-xs text-stone-600">{accentColor}</span>
          </div>
        </section>

        <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-semibold text-stone-900">{t.seoSectionTitle}</h2>
          </div>
          <div>
            <label className="mb-1 block text-xs text-stone-600">{t.seoTitleLabel}</label>
            <input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-stone-600">{t.seoDescLabel}</label>
            <textarea
              rows={2}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-stone-600">{t.seoKeywordsLabel}</label>
            <input
              value={seoKeywords}
              onChange={(e) => setSeoKeywords(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
            />
          </div>
        </section>

        <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-stone-900">Custom Storefront Menu</h2>
            <button
              type="button"
              onClick={() => setMenu([...menu, { label: "New Link", href: "#catalog" }])}
              className="inline-flex items-center gap-1 rounded border border-stone-300 px-2 py-1 text-xs"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {menu.map((m, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  value={m.label}
                  onChange={(e) =>
                    setMenu(menu.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                  }
                  className="w-1/2 rounded border border-stone-300 px-2.5 py-1 text-xs"
                />
                <input
                  value={m.href}
                  onChange={(e) =>
                    setMenu(menu.map((x, i) => (i === idx ? { ...x, href: e.target.value } : x)))
                  }
                  className="w-1/2 rounded border border-stone-300 px-2.5 py-1 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setMenu(menu.filter((_, i) => i !== idx))}
                  className="text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-stone-900">Custom Homepage Sections</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {blocks.map((b, idx) => (
              <div
                key={b.id}
                className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase text-stone-600">{b.type}</span>
                  <input
                    type="checkbox"
                    checked={b.enabled}
                    onChange={(e) =>
                      setBlocks(
                        blocks.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x))
                      )
                    }
                  />
                </div>
                <input
                  value={b.title}
                  onChange={(e) =>
                    setBlocks(
                      blocks.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                    )
                  }
                  className="w-full rounded border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium"
                />
                <textarea
                  rows={2}
                  value={b.subtitle}
                  onChange={(e) =>
                    setBlocks(
                      blocks.map((x, i) => (i === idx ? { ...x, subtitle: e.target.value } : x))
                    )
                  }
                  className="w-full rounded border border-stone-300 bg-white px-2.5 py-1 text-xs"
                />
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-stone-900">Custom Admin Sidebar</h2>
          {sidebar.map((s, idx) => (
            <div key={s.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={s.enabled}
                disabled={s.id === "builder"}
                onChange={(e) =>
                  setSidebar(
                    sidebar.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x))
                  )
                }
              />
              <input
                value={s.label}
                onChange={(e) =>
                  setSidebar(
                    sidebar.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x))
                  )
                }
                className="flex-1 rounded border border-stone-300 px-2.5 py-1 text-xs"
              />
            </div>
          ))}
        </section>

        <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-stone-900">Custom Dashboard Panels</h2>
          {panels.map((p, idx) => (
            <div key={p.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={p.enabled}
                onChange={(e) =>
                  setPanels(
                    panels.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x))
                  )
                }
              />
              <input
                value={p.title}
                onChange={(e) =>
                  setPanels(panels.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                }
                className="flex-1 rounded border border-stone-300 px-2.5 py-1 text-xs"
              />
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
