import { PanelLeft, Plus, Trash2 } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { DashboardPanel, HomepageBlock, MenuLink, SidebarItem } from "~/core/schemas";

export interface LayoutMenusPanelProps {
  menu: MenuLink[];
  blocks: HomepageBlock[];
  sidebar: SidebarItem[];
  showStorefrontSidebar: boolean;
  storefrontSidebar: SidebarItem[];
  panels: DashboardPanel[];
  onMenuChange: (next: MenuLink[]) => void;
  onBlocksChange: (next: HomepageBlock[]) => void;
  onSidebarChange: (next: SidebarItem[]) => void;
  onShowStorefrontSidebarChange: (next: boolean) => void;
  onStorefrontSidebarChange: (next: SidebarItem[]) => void;
  onPanelsChange: (next: DashboardPanel[]) => void;
}

export function LayoutMenusPanel({
  menu,
  blocks,
  sidebar,
  showStorefrontSidebar,
  storefrontSidebar,
  panels,
  onMenuChange,
  onBlocksChange,
  onSidebarChange,
  onShowStorefrontSidebarChange,
  onStorefrontSidebarChange,
  onPanelsChange,
}: LayoutMenusPanelProps) {
  const { t } = useLocale();

  function addStorefrontSidebarItem() {
    const id = `nav-${storefrontSidebar.length + 1}-${Date.now().toString(36)}`;
    onStorefrontSidebarChange([
      ...storefrontSidebar,
      { id, label: "Catalog", path: APP_ROUTES.PUBLIC_CATALOG, enabled: true },
    ]);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <PanelLeft className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <div>
              <h2 className="text-sm font-semibold text-stone-900">{t.storefrontSidebarTitle}</h2>
              <p className="text-xs text-stone-500">{t.storefrontSidebarHint}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700">
              <input
                type="checkbox"
                checked={showStorefrontSidebar}
                onChange={(e) => onShowStorefrontSidebarChange(e.target.checked)}
              />
              {t.showStorefrontSidebarLabel}
            </label>
            <button
              type="button"
              onClick={addStorefrontSidebarItem}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <Plus className="h-3 w-3" /> {t.addSidebarItemBtn}
            </button>
          </div>
        </div>

        {storefrontSidebar.length > 0 && (
          <div className="grid gap-2 md:grid-cols-2">
            {storefrontSidebar.map((item, idx) => (
              <div key={item.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label={`Enable ${item.label || item.id}`}
                  checked={item.enabled}
                  onChange={(e) =>
                    onStorefrontSidebarChange(
                      storefrontSidebar.map((x, i) =>
                        i === idx ? { ...x, enabled: e.target.checked } : x
                      )
                    )
                  }
                />
                <input
                  aria-label={`Sidebar label ${idx + 1}`}
                  value={item.label}
                  onChange={(e) =>
                    onStorefrontSidebarChange(
                      storefrontSidebar.map((x, i) =>
                        i === idx ? { ...x, label: e.target.value } : x
                      )
                    )
                  }
                  className="w-1/2 rounded border border-stone-300 px-2.5 py-1 text-xs"
                />
                <input
                  aria-label={`Sidebar path ${idx + 1}`}
                  value={item.path}
                  onChange={(e) =>
                    onStorefrontSidebarChange(
                      storefrontSidebar.map((x, i) =>
                        i === idx ? { ...x, path: e.target.value } : x
                      )
                    )
                  }
                  className="w-1/2 rounded border border-stone-300 px-2.5 py-1 font-mono text-xs"
                />
                <button
                  type="button"
                  aria-label={`Remove ${item.label || item.id}`}
                  onClick={() =>
                    onStorefrontSidebarChange(storefrontSidebar.filter((_, i) => i !== idx))
                  }
                  className="text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-900">Custom Storefront Menu</h2>
          <button
            type="button"
            onClick={() => onMenuChange([...menu, { label: "New Link", href: "#catalog" }])}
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
                  onMenuChange(
                    menu.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x))
                  )
                }
                className="w-1/2 rounded border border-stone-300 px-2.5 py-1 text-xs"
              />
              <input
                value={m.href}
                onChange={(e) =>
                  onMenuChange(menu.map((x, i) => (i === idx ? { ...x, href: e.target.value } : x)))
                }
                className="w-1/2 rounded border border-stone-300 px-2.5 py-1 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => onMenuChange(menu.filter((_, i) => i !== idx))}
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
                    onBlocksChange(
                      blocks.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x))
                    )
                  }
                />
              </div>
              <input
                value={b.title}
                onChange={(e) =>
                  onBlocksChange(
                    blocks.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                  )
                }
                className="w-full rounded border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium"
              />
              <textarea
                rows={2}
                value={b.subtitle}
                onChange={(e) =>
                  onBlocksChange(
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
                onSidebarChange(
                  sidebar.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x))
                )
              }
            />
            <input
              value={s.label}
              onChange={(e) =>
                onSidebarChange(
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
                onPanelsChange(
                  panels.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x))
                )
              }
            />
            <input
              value={p.title}
              onChange={(e) =>
                onPanelsChange(
                  panels.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                )
              }
              className="flex-1 rounded border border-stone-300 px-2.5 py-1 text-xs"
            />
          </div>
        ))}
      </section>
    </div>
  );
}
