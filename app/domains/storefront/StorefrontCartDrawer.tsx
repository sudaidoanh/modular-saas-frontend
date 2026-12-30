import React from "react";
import { X } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Product } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

export interface CartItem {
  product: Product;
  qty: number;
}

interface StorefrontCartDrawerProps {
  cartItems: CartItem[];
  cartTotal: number;
  customerName: string;
  customerEmail: string;
  checkingOut: boolean;
  error: string;
  accent: string;
  onClose: () => void;
  onRemoveItem: (productId: string) => void;
  onCustomerNameChange: (value: string) => void;
  onCustomerEmailChange: (value: string) => void;
  onSubmitCheckout: (e: React.FormEvent) => void;
}

export function StorefrontCartDrawer({
  cartItems,
  cartTotal,
  customerName,
  customerEmail,
  checkingOut,
  error,
  accent,
  onClose,
  onRemoveItem,
  onCustomerNameChange,
  onCustomerEmailChange,
  onSubmitCheckout,
}: StorefrontCartDrawerProps) {
  const { t } = useLocale();

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <div className="flex h-full w-full max-w-[100vw] flex-col bg-white p-5 shadow-xl sm:max-w-md sm:p-6">
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <h3 className="text-base font-semibold text-stone-900">{t.cartLabel}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.actionCancel}
            className="rounded p-1 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto py-4">
          {cartItems.length === 0 ? (
            <p className="text-sm text-stone-500">{t.cartEmpty}</p>
          ) : (
            cartItems.map(({ product, qty }) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-900">{product.name}</p>
                  <p className="text-xs text-stone-500">
                    {qty} × {formatMoney(product.price_cents, product.currency)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveItem(product.id)}
                  aria-label={`${t.cartRemoveItem} ${product.name}`}
                  className="shrink-0 rounded px-1.5 py-0.5 text-xs text-red-600 hover:bg-red-50 hover:underline"
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>

        {cartItems.length > 0 && (
          <form onSubmit={onSubmitCheckout} className="space-y-3 border-t border-stone-200 pt-4">
            <div className="flex justify-between text-sm font-semibold text-stone-900">
              <span>{t.cartTotalLabel}</span>
              <span>{formatMoney(cartTotal)}</span>
            </div>
            <div>
              <label
                htmlFor="cart-customer-name"
                className="mb-1 block text-xs font-medium text-stone-600"
              >
                {t.cartNameLabel}
              </label>
              <input
                id="cart-customer-name"
                value={customerName}
                onChange={(e) => onCustomerNameChange(e.target.value)}
                placeholder={t.cartNamePlaceholder}
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm placeholder:text-stone-400"
              />
            </div>
            <div>
              <label
                htmlFor="cart-customer-email"
                className="mb-1 block text-xs font-medium text-stone-600"
              >
                {t.cartEmailLabel}
              </label>
              <input
                id="cart-customer-email"
                type="email"
                value={customerEmail}
                onChange={(e) => onCustomerEmailChange(e.target.value)}
                placeholder={t.cartEmailPlaceholder}
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm placeholder:text-stone-400"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={checkingOut}
              className="w-full rounded-lg py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              style={{ backgroundColor: accent }}
            >
              {t.proceedCheckout}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
