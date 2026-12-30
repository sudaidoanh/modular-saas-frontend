import React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category } from "~/core/schemas";

export interface CategoryDraft {
  name: string;
  slug: string;
}

interface CatalogCategoriesPanelProps {
  categories: Category[];
  canWrite: boolean;
  hasToken: boolean;
  catName: string;
  catSlug: string;
  editingCatId: string | null;
  catDraft: CategoryDraft;
  busyId: string | null;
  onCatNameChange: (value: string) => void;
  onCatSlugChange: (value: string) => void;
  onCatDraftChange: (updater: (prev: CategoryDraft) => CategoryDraft) => void;
  onAddCategory: (e: React.FormEvent) => void;
  onStartEditCategory: (category: Category) => void;
  onSaveCategory: (e: React.FormEvent, id: string) => void;
  onCancelEditCategory: () => void;
  onDeleteCategory: (id: string) => void;
}

export function CatalogCategoriesPanel({
  categories,
  canWrite,
  hasToken,
  catName,
  catSlug,
  editingCatId,
  catDraft,
  busyId,
  onCatNameChange,
  onCatSlugChange,
  onCatDraftChange,
  onAddCategory,
  onStartEditCategory,
  onSaveCategory,
  onCancelEditCategory,
  onDeleteCategory,
}: CatalogCategoriesPanelProps) {
  const { t } = useLocale();

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-5">
      <h2 className="text-sm font-semibold text-stone-900">
        {t.categoriesHeading} ({categories.length})
      </h2>
      <div className="space-y-2">
        {categories.map((c) => {
          const isEditing = canWrite && editingCatId === c.id;
          const isBusy = busyId === c.id;

          return (
            <div
              key={c.id}
              className="rounded-lg border border-stone-100 bg-stone-50 px-3 py-2 text-xs"
            >
              {isEditing ? (
                <form onSubmit={(e) => onSaveCategory(e, c.id)} className="space-y-2">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      aria-label={`Edit name for category ${c.name}`}
                      value={catDraft.name}
                      onChange={(e) =>
                        onCatDraftChange((prev) => ({ ...prev, name: e.target.value }))
                      }
                      required
                      className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                    />
                    <input
                      aria-label={`Edit slug for category ${c.name}`}
                      value={catDraft.slug}
                      onChange={(e) =>
                        onCatDraftChange((prev) => ({ ...prev, slug: e.target.value }))
                      }
                      required
                      className="rounded border border-stone-300 bg-white px-2 py-1 font-mono text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      data-testid={`save-category-${c.id}`}
                      disabled={isBusy}
                      className="rounded bg-stone-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                    >
                      {t.actionSave}
                    </button>
                    <button
                      type="button"
                      data-testid={`cancel-category-${c.id}`}
                      disabled={isBusy}
                      onClick={onCancelEditCategory}
                      className="rounded border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                    >
                      {t.actionCancel}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-stone-900">{c.name}</span>
                    <span className="ml-2 font-mono text-stone-500">/{c.slug}</span>
                  </div>
                  {canWrite && hasToken && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid={`edit-category-${c.id}`}
                        onClick={() => onStartEditCategory(c)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 hover:text-stone-900"
                      >
                        <Pencil className="h-3 w-3" /> {t.actionEdit}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete category ${c.name}`}
                        onClick={() => onDeleteCategory(c.id)}
                        className="text-stone-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {canWrite && (
        <form onSubmit={onAddCategory} className="space-y-2 border-t border-stone-100 pt-3">
          <input
            value={catName}
            onChange={(e) => {
              onCatNameChange(e.target.value);
              onCatSlugChange(
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/(^-|-$)/g, "")
              );
            }}
            placeholder="Category name"
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
          />
          <input
            value={catSlug}
            onChange={(e) => onCatSlugChange(e.target.value)}
            placeholder="slug"
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
          />
          <button className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white">
            <Plus className="h-3.5 w-3.5" /> {t.addCategory}
          </button>
        </form>
      )}
    </div>
  );
}
