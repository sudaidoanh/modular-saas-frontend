import { Link } from "react-router";
import { ArrowRight, Building2 } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Product } from "~/core/schemas";
import { formatMoney, resolveProductImage } from "~/core/tenant/tenantHost";

interface ProductCardProps {
  product: Product;
  branchName: string | null | undefined;
  accent: string;
  ctaLabel?: string;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({
  product,
  branchName,
  accent,
  ctaLabel,
  onAddToCart,
}: ProductCardProps) {
  const { locale, t } = useLocale();
  const productImg = resolveProductImage(product.image_url, product.sku, product.category_slug);
  const productHref = `${APP_ROUTES.PRODUCTS_BASE}/${encodeURIComponent(product.sku)}`;
  const rawCta = ctaLabel?.trim() || "";
  const resolvedCta =
    !rawCta || (locale === "vi" && /^add to cart$/i.test(rawCta)) ? t.addToCartBtn : rawCta;

  return (
    <div className="group flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
      <Link
        to={productHref}
        className="block overflow-hidden border-b border-stone-100 bg-stone-100"
      >
        <img
          src={productImg}
          alt={product.name}
          className="h-44 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          loading="lazy"
        />
      </Link>
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[11px] text-stone-400">{product.sku}</span>
            {product.category_name && (
              <span className="shrink-0 rounded bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600">
                {product.category_name}
              </span>
            )}
          </div>
          <h3 className="mt-2 text-base font-semibold text-stone-900">
            <Link to={productHref} className="hover:underline">
              {product.name}
            </Link>
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-600">
            {product.description}
          </p>
          {branchName && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono text-[10px] font-medium text-teal-800">
              <Building2 className="h-3 w-3 shrink-0" /> {branchName}
            </span>
          )}
          <div className="mt-3">
            <Link
              to={productHref}
              className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
              style={{ color: accent }}
            >
              {t.viewDetailsBtn}
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
          <div>
            <p className="text-base font-bold text-stone-900">
              {formatMoney(product.price_cents, product.currency)}
            </p>
            <p className="text-[11px] text-stone-500">
              {product.stock_qty} {t.inStock}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onAddToCart(product)}
            disabled={product.stock_qty <= 0}
            className="shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
            style={{ backgroundColor: accent }}
          >
            {resolvedCta}
          </button>
        </div>
      </div>
    </div>
  );
}
