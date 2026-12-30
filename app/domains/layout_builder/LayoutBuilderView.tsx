import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { Check, Save } from "lucide-react";
import { isConflictError, portalApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  DashboardPanel,
  HomepageBlock,
  MenuLink,
  SidebarItem,
  TranslationsMap,
} from "~/core/schemas";
import { isSafeAssetUrl } from "~/core/tenant/tenantHost";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { LayoutBrandingPanel } from "./LayoutBrandingPanel";
import { LayoutMenusPanel } from "./LayoutMenusPanel";

export function LayoutBuilderView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canEdit = dashboard.actor.permissions.includes(PERMISSIONS.LAYOUT_WRITE);
  const ui = dashboard.ui_config;

  const [brandName, setBrandName] = useState(ui.brand_name);
  const [tagline, setTagline] = useState(ui.tagline);
  const [accentColor, setAccentColor] = useState(ui.accent_color);
  const [logoUrl, setLogoUrl] = useState(ui.logo_url ?? "");
  const [seoTitle, setSeoTitle] = useState(ui.seo_title);
  const [seoDescription, setSeoDescription] = useState(ui.seo_description);
  const [seoKeywords, setSeoKeywords] = useState(ui.seo_keywords);
  const [homeFeaturedLimit, setHomeFeaturedLimit] = useState(ui.home_featured_limit ?? 4);
  const [homeBlogLimit, setHomeBlogLimit] = useState(ui.home_blog_limit ?? 3);
  const [homeLookupLimit, setHomeLookupLimit] = useState(ui.home_lookup_limit ?? 3);
  const [translations, setTranslations] = useState<TranslationsMap>(ui.translations ?? {});
  const [menu, setMenu] = useState<MenuLink[]>(ui.header_menu);
  const [blocks, setBlocks] = useState<HomepageBlock[]>(ui.homepage_blocks);
  const [sidebar, setSidebar] = useState<SidebarItem[]>(ui.sidebar_items);
  const [showStorefrontSidebar, setShowStorefrontSidebar] = useState(
    ui.show_storefront_sidebar !== false
  );
  const [storefrontSidebar, setStorefrontSidebar] = useState<SidebarItem[]>(
    ui.storefront_sidebar ?? []
  );
  const [panels, setPanels] = useState<DashboardPanel[]>(ui.dashboard_panels);
  const [versionLock, setVersionLock] = useState(ui.version_lock);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);
  const dirtyRef = useRef(false);
  const companyIdRef = useRef(ui.company_id);

  function editField<T>(setter: (value: T) => void) {
    return (value: T) => {
      dirtyRef.current = true;
      setter(value);
    };
  }

  useEffect(() => {
    const companyChanged = ui.company_id !== companyIdRef.current;
    if (dirtyRef.current && !companyChanged) return;
    companyIdRef.current = ui.company_id;
    dirtyRef.current = false;
    setBrandName(ui.brand_name);
    setTagline(ui.tagline);
    setAccentColor(ui.accent_color);
    setLogoUrl(ui.logo_url ?? "");
    setSeoTitle(ui.seo_title);
    setSeoDescription(ui.seo_description);
    setSeoKeywords(ui.seo_keywords);
    setHomeFeaturedLimit(ui.home_featured_limit ?? 4);
    setHomeBlogLimit(ui.home_blog_limit ?? 3);
    setHomeLookupLimit(ui.home_lookup_limit ?? 3);
    setTranslations(ui.translations ?? {});
    setMenu(ui.header_menu);
    setBlocks(ui.homepage_blocks);
    setSidebar(ui.sidebar_items);
    setShowStorefrontSidebar(ui.show_storefront_sidebar !== false);
    setStorefrontSidebar(ui.storefront_sidebar ?? []);
    setPanels(ui.dashboard_panels);
    setVersionLock(ui.version_lock);
  }, [ui]);

  async function handleReload() {
    setReloading(true);
    setError("");
    try {
      dirtyRef.current = false;
      await reloadDashboard();
      setStaleConflict(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Reload failed");
    } finally {
      setReloading(false);
    }
  }

  async function handleUploadLogo(file: File) {
    if (!token) return;
    setUploadingLogo(true);
    setError("");
    setSavedMsg("");
    try {
      const res = await portalApi.uploadLogo(token, file);
      setLogoUrl(res.logo_url);
      if (res.version_lock !== undefined) setVersionLock(res.version_lock);
      setSavedMsg(t.companyLogoUploaded);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Logo upload failed");
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSave() {
    if (!token) return;
    const trimmedLogo = logoUrl.trim();
    if (trimmedLogo && !isSafeAssetUrl(trimmedLogo)) {
      setError(t.invalidImageUrlError);
      return;
    }
    setSaving(true);
    setSavedMsg("");
    setError("");
    setStaleConflict(false);
    try {
      const saved = await portalApi.updateLayout(token, {
        brand_name: brandName,
        tagline,
        logo_url: trimmedLogo || null,
        accent_color: accentColor,
        surface_theme: ui.surface_theme,
        seo_title: seoTitle,
        seo_description: seoDescription,
        seo_keywords: seoKeywords,
        header_menu: menu,
        homepage_blocks: blocks,
        sidebar_items: sidebar,
        show_storefront_sidebar: showStorefrontSidebar,
        storefront_sidebar: storefrontSidebar,
        home_featured_limit: homeFeaturedLimit,
        home_blog_limit: homeBlogLimit,
        home_lookup_limit: homeLookupLimit,
        dashboard_panels: panels,
        translations,
        version_lock: versionLock,
      });
      if (saved?.version_lock !== undefined) setVersionLock(saved.version_lock);
      dirtyRef.current = false;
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
            {t.versionLockLabel}: v{versionLock}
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

      <LayoutBrandingPanel
        brandName={brandName}
        tagline={tagline}
        accentColor={accentColor}
        logoUrl={logoUrl}
        uploadingLogo={uploadingLogo}
        canEdit={canEdit}
        seoTitle={seoTitle}
        seoDescription={seoDescription}
        seoKeywords={seoKeywords}
        homeFeaturedLimit={homeFeaturedLimit}
        homeBlogLimit={homeBlogLimit}
        homeLookupLimit={homeLookupLimit}
        translations={translations}
        onBrandNameChange={editField(setBrandName)}
        onTaglineChange={editField(setTagline)}
        onAccentColorChange={editField(setAccentColor)}
        onLogoUrlChange={editField(setLogoUrl)}
        onUploadLogo={handleUploadLogo}
        onSeoTitleChange={editField(setSeoTitle)}
        onSeoDescriptionChange={editField(setSeoDescription)}
        onSeoKeywordsChange={editField(setSeoKeywords)}
        onHomeFeaturedLimitChange={editField(setHomeFeaturedLimit)}
        onHomeBlogLimitChange={editField(setHomeBlogLimit)}
        onHomeLookupLimitChange={editField(setHomeLookupLimit)}
        onTranslationsChange={editField(setTranslations)}
      />

      <LayoutMenusPanel
        menu={menu}
        blocks={blocks}
        sidebar={sidebar}
        showStorefrontSidebar={showStorefrontSidebar}
        storefrontSidebar={storefrontSidebar}
        panels={panels}
        onMenuChange={editField(setMenu)}
        onBlocksChange={editField(setBlocks)}
        onSidebarChange={editField(setSidebar)}
        onShowStorefrontSidebarChange={editField(setShowStorefrontSidebar)}
        onStorefrontSidebarChange={editField(setStorefrontSidebar)}
        onPanelsChange={editField(setPanels)}
      />
    </div>
  );
}
