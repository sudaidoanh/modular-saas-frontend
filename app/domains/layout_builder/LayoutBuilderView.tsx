import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { Alert, Badge, Button, Group, Stack, Text, Title } from "@mantine/core";
import { Check, Save } from "lucide-react";
import * as domainApis from "~/core/api/domainApis";
import { ApiError, isConflictError, portalApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  Category,
  CustomPage,
  DashboardPanel,
  HomepageBlock,
  MenuLink,
  SidebarItem,
  TranslationsMap,
} from "~/core/schemas";
import { isSafeAssetUrl } from "~/core/tenant/tenantHost";
import { localizeHttpErrorMessage, localizeValidationError } from "~/core/ui/HttpErrorFormatter";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { LayoutBrandingPanel } from "./LayoutBrandingPanel";
import { LayoutCustomPagesPanel } from "./LayoutCustomPagesPanel";
import { LayoutMenusPanel } from "./LayoutMenusPanel";
import {
  createStarterCustomPage,
  deriveSlugFromPath,
  getCustomPageSlugError,
  uniqueSlug,
} from "./validators";

export function LayoutBuilderView() {
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canEdit = dashboard.actor.permissions.includes(PERMISSIONS.LAYOUT_WRITE);
  const hasCommerce = dashboard.company.enabled_modules.includes(MODULE_KEYS.COMMERCE);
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
  const [customPages, setCustomPages] = useState<CustomPage[]>(ui.custom_pages ?? []);
  const [expandedPageId, setExpandedPageId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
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
    setCustomPages(ui.custom_pages ?? []);
    setPanels(ui.dashboard_panels);
    setVersionLock(ui.version_lock);
  }, [ui]);

  useEffect(() => {
    const commerce = Object.prototype.hasOwnProperty.call(domainApis, "commerceApi")
      ? domainApis.commerceApi
      : undefined;
    if (!token || !hasCommerce || typeof commerce?.listCategories !== "function") return;
    let cancelled = false;
    commerce
      .listCategories(token)
      .then((list) => {
        if (!cancelled) setCategories(list);
      })
      .catch(() => {
        // Optional helper data for custom page product sections
      });
    return () => {
      cancelled = true;
    };
  }, [token, hasCommerce, ui.company_id]);

  function handleCreatePageFromPath(
    rawPath: string,
    suggestedLabel: string,
    suggestedLabelVi: string | undefined,
    applyPath: (newPath: string) => void
  ) {
    const slug = uniqueSlug(deriveSlugFromPath(rawPath), customPages);
    const created = createStarterCustomPage(slug, suggestedLabel, suggestedLabelVi);
    dirtyRef.current = true;
    setCustomPages((prev) => [...prev, created]);
    setExpandedPageId(created.id);
    applyPath(`${APP_ROUTES.PAGES_BASE}/${slug}`);
  }

  function handleAddPageToMenu(page: CustomPage) {
    const href = `${APP_ROUTES.PAGES_BASE}/${page.slug}`;
    dirtyRef.current = true;
    setMenu((prev) =>
      prev.some((m) => m.href.trim() === href)
        ? prev
        : [...prev, { label: page.title || page.slug, label_vi: page.title_vi, href }]
    );
    setSavedMsg(t.customPageAddedToMenuNotice);
  }

  function handleAddPageToSidebar(page: CustomPage) {
    const path = `${APP_ROUTES.PAGES_BASE}/${page.slug}`;
    dirtyRef.current = true;
    setStorefrontSidebar((prev) =>
      prev.some((s) => s.path.trim() === path)
        ? prev
        : [
            ...prev,
            {
              id: `page-${page.slug}-${Date.now().toString(36)}`,
              label: page.title || page.slug,
              label_vi: page.title_vi,
              path,
              enabled: true,
            },
          ]
    );
    setSavedMsg(t.customPageAddedToSidebarNotice);
  }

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
    for (const page of customPages) {
      const slugErr = getCustomPageSlugError(page, customPages);
      if (slugErr) {
        setExpandedPageId(page.id);
        setError(
          slugErr === "reserved"
            ? t.customPageSlugReservedError
            : slugErr === "duplicate"
              ? t.customPageSlugDuplicateError
              : t.customPageSlugInvalidError
        );
        return;
      }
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
        custom_pages: customPages,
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
      setSavedMsg("Saved! Storefront UI, custom pages, SSR SEO meta tags, and menus updated.");
    } catch (e: unknown) {
      if (isConflictError(e)) {
        setStaleConflict(true);
      } else if (e instanceof ApiError) {
        const msg =
          e.status === 422 && e.fieldErrors.length > 0
            ? e.fieldErrors
                .map((fe) => {
                  const text = localizeValidationError(fe, locale, t);
                  return fe.field ? `${fe.field}: ${text}` : text;
                })
                .join(" • ")
            : localizeHttpErrorMessage(e.message, e.status, locale, t);
        setError(msg);
      } else {
        setError(e instanceof Error ? e.message : "Save failed");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" gap="md" wrap="wrap">
        <div>
          <Title order={1} size="h2">
            {t.builderTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.builderSubtitle}
          </Text>
        </div>
        <Group gap="xs" wrap="wrap">
          <Badge
            data-testid="layout-version-lock"
            variant="light"
            color="teal"
            size="md"
            radius="md"
            ff="monospace"
          >
            {t.versionLockLabel}: v{versionLock}
          </Badge>
          {canEdit && (
            <Button
              type="button"
              onClick={handleSave}
              loading={saving}
              disabled={saving}
              size="xs"
              leftSection={<Save className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {saving ? t.saving : t.saveConfig}
            </Button>
          )}
        </Group>
      </Group>

      <Group gap="xs" wrap="wrap">
        <Button component="a" href="#builder-branding" size="compact-xs" variant="default">
          {t.builderSectionBranding}
        </Button>
        <Button component="a" href="#builder-custom-pages" size="compact-xs" variant="default">
          {t.builderSectionPages} ({customPages.length})
        </Button>
        <Button component="a" href="#builder-navigation" size="compact-xs" variant="default">
          {t.builderSectionNavigation}
        </Button>
      </Group>

      {staleConflict && <StaleVersionBanner onReload={handleReload} reloading={reloading} />}

      {savedMsg && (
        <Alert
          color="teal"
          variant="light"
          radius="md"
          icon={<Check className="h-4 w-4" aria-hidden="true" />}
        >
          {savedMsg}
        </Alert>
      )}
      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}

      <div id="builder-branding">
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
      </div>

      <LayoutCustomPagesPanel
        pages={customPages}
        categories={categories}
        canEdit={canEdit}
        expandedPageId={expandedPageId}
        onExpandedPageIdChange={setExpandedPageId}
        onPagesChange={editField(setCustomPages)}
        onAddPageToMenu={handleAddPageToMenu}
        onAddPageToSidebar={handleAddPageToSidebar}
      />

      <LayoutMenusPanel
        menu={menu}
        blocks={blocks}
        sidebar={sidebar}
        showStorefrontSidebar={showStorefrontSidebar}
        storefrontSidebar={storefrontSidebar}
        panels={panels}
        customPages={customPages}
        onMenuChange={editField(setMenu)}
        onBlocksChange={editField(setBlocks)}
        onSidebarChange={editField(setSidebar)}
        onShowStorefrontSidebarChange={editField(setShowStorefrontSidebar)}
        onStorefrontSidebarChange={editField(setStorefrontSidebar)}
        onPanelsChange={editField(setPanels)}
        onCreatePageFromPath={handleCreatePageFromPath}
      />
    </Stack>
  );
}
