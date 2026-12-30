import { Link } from "react-router";
import { Pencil, Trash2 } from "lucide-react";
import { PAGINATION_LIMITS, adminCatalogCategoryEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";

interface CatalogCategoriesPanelProps {
  categories: Category[];
  totalCategories: number;
  page: number;
  pageSize: number;
  canWrite: boolean;
  hasToken: boolean;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  onRequestDeleteCategory: (category: Category) => void;
}

export function CatalogCategoriesPanel({
  categories,
  totalCategories,
  page,
  pageSize,
  canWrite,
  hasToken,
  onPageChange,
  onPageSizeChange,
  onRequestDeleteCategory,
}: CatalogCategoriesPanelProps) {
  const { t } = useLocale();

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-stone-900">
        {t.categoriesHeading} ({totalCategories})
      </h2>

      <div className="overflow-x-auto rounded-lg border border-stone-200">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-3 py-2 font-medium">Category</th>
              <th className="px-3 py-2 font-medium">Slug</th>
              <th className="px-3 py-2 font-medium">Ver</th>
              {canWrite && hasToken && (
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {categories.length === 0 ? (
              <tr>
                <td
                  colSpan={canWrite && hasToken ? 4 : 3}
                  className="px-3 py-6 text-center text-stone-500"
                >
                  No categories yet.
                </td>
              </tr>
            ) : (
              categories.map((category) => (
                <tr key={category.id} data-testid={`category-row-${category.id}`}>
                  <td className="px-3 py-2.5 font-semibold text-stone-900">{category.name}</td>
                  <td className="px-3 py-2.5 font-mono text-stone-500">/{category.slug}</td>
                  <td className="px-3 py-2.5">
                    <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                      v{category.version_lock}
                    </span>
                  </td>
                  {canWrite && hasToken && (
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={adminCatalogCategoryEditPath(category.id)}
                          data-testid={`edit-category-${category.id}`}
                          className="inline-flex items-center gap-1 rounded border border-stone-200 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          <Pencil className="h-3 w-3" /> {t.actionEdit}
                        </Link>
                        <button
                          type="button"
                          aria-label={`Delete category ${category.name}`}
                          data-testid={`delete-category-${category.id}`}
                          onClick={() => onRequestDeleteCategory(category)}
                          className="inline-flex items-center rounded border border-red-200 bg-red-50 p-1 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={totalCategories}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
}
