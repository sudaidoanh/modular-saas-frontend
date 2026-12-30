import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { commerceApi, generateIdempotencyKey, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationsMap } from "~/core/schemas";
import { LocalizedFieldsInput } from "~/core/ui/LocalizedFieldsInput";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface CatalogCategoryFormViewProps {
  mode: "create" | "edit";
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function CatalogCategoryFormView({ mode }: CatalogCategoryFormViewProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [translations, setTranslations] = useState<TranslationsMap>({});
  const [icon, setIcon] = useState("tag");
  const [sortOrder, setSortOrder] = useState("0");
  const [isVisible, setIsVisible] = useState(true);
  const [versionLock, setVersionLock] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("category-create")
  );
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  const resetCreateKey = () => {
    if (mode === "create") {
      setIdempotencyKey(generateIdempotencyKey("category-create"));
    }
  };

  const loadRecord = useCallback(async () => {
    if (!token || mode !== "edit" || !id) return;
    setLoading(true);
    setError("");
    setStaleConflict(false);
    try {
      const cat = await commerceApi.getCategoryById(token, id);
      setName(cat.name);
      setSlug(cat.slug);
      setDescription(cat.description || "");
      setTranslations(cat.translations ?? {});
      setIcon(cat.icon || "tag");
      setSortOrder(String(cat.sort_order));
      setIsVisible(cat.is_visible);
      setVersionLock(cat.version_lock);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load category");
    } finally {
      setLoading(false);
    }
  }, [token, mode, id]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError("");
    setStaleConflict(false);

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      icon: icon.trim() || "tag",
      sort_order: Number(sortOrder) || 0,
      is_visible: isVisible,
      translations,
    };

    try {
      if (mode === "create") {
        await commerceApi.createCategory(token, payload, idempotencyKey);
        setIdempotencyKey(generateIdempotencyKey("category-create"));
      } else if (id) {
        await commerceApi.updateCategory(token, id, {
          ...payload,
          version_lock: versionLock,
        });
      }
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_CATALOG);
    } catch (err: unknown) {
      if (mode === "edit" && isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to save category");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={APP_ROUTES.ADMIN_CATALOG}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-stone-900">
            {mode === "create" ? t.createCategoryTitle : t.editCategoryTitle}
          </h1>
        </div>
        {mode === "edit" && (
          <span
            data-testid="category-form-version"
            className="rounded-lg bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800"
          >
            {t.versionLockLabel}: v{versionLock}
          </span>
        )}
      </div>

      {staleConflict && <StaleVersionBanner onReload={loadRecord} reloading={loading} />}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.loadingRecord}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="category-name"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Category Name
              </label>
              <input
                id="category-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (mode === "create") setSlug(slugify(e.target.value));
                  resetCreateKey();
                }}
                placeholder="Espresso"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="category-slug"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Slug
              </label>
              <input
                id="category-slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  resetCreateKey();
                }}
                placeholder="espresso"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="category-description"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Description
              </label>
              <textarea
                id="category-description"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  resetCreateKey();
                }}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="category-icon"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Icon
              </label>
              <input
                id="category-icon"
                value={icon}
                onChange={(e) => {
                  setIcon(e.target.value);
                  resetCreateKey();
                }}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="category-sort"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Sort Order
              </label>
              <input
                id="category-sort"
                type="number"
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value);
                  resetCreateKey();
                }}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-stone-700">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => {
                setIsVisible(e.target.checked);
                resetCreateKey();
              }}
              className="h-3.5 w-3.5 rounded border-stone-300"
            />
            <span>Visible on storefront</span>
          </label>

          <LocalizedFieldsInput
            value={translations}
            onChange={(next) => {
              setTranslations(next);
              resetCreateKey();
            }}
            fields={[
              { key: "name", label: "Category Name", placeholder: name },
              {
                key: "description",
                label: "Description",
                multiline: true,
                placeholder: description,
              },
            ]}
          />

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4">
            <Link
              to={APP_ROUTES.ADMIN_CATALOG}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.actionCancel}
            </Link>
            <button
              type="submit"
              disabled={saving}
              data-testid="submit-category-form"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? t.saving : mode === "create" ? t.addCategory : t.actionSave}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
