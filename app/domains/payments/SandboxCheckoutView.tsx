import { useState } from "react";
import { Link, useLocation } from "react-router";
import { CheckCircle2, CreditCard, ExternalLink, RefreshCw, ShieldAlert } from "lucide-react";
import { paymentsApi } from "~/core/api/domainApis";
import { APP_ROUTES, SEO_DEFAULTS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import { formatMoney } from "~/core/tenant/tenantHost";

interface CheckoutState {
  flowType?: "order" | "lookup";
  order?: {
    order_id: string;
    order_number: string;
    intent_id: string;
    total_cents: number;
    customer_email: string;
  };
}

export function SandboxCheckoutView() {
  const { t } = useLocale();
  const location = useLocation();
  const state = (location.state || {}) as CheckoutState;
  const order = state.order;
  const flowType = state.flowType || "order";
  const [idemKey] = useState(() => `idem-${order?.intent_id || Date.now()}`);
  const [logs, setLogs] = useState<Array<Record<string, unknown>>>([]);
  const [busy, setBusy] = useState(false);

  if (!order) {
    return (
      <div className="min-h-screen max-w-full overflow-x-clip bg-stone-50 px-4 py-12">
        <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-xs">
          <LanguageSwitcher />
          <Link
            to={APP_ROUTES.HOME}
            className="inline-block rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white"
          >
            {t.backToPortal}
          </Link>
        </div>
      </div>
    );
  }

  async function simulate(
    eventType: "payment.succeeded" | "payment.failed" | "payment.refunded",
    customKey?: string
  ) {
    setBusy(true);
    try {
      const res = await paymentsApi.simulateWebhook({
        flow_type: flowType,
        reference_id: order!.order_id,
        intent_id: order!.intent_id,
        event_type: eventType,
        idempotency_key: customKey || idemKey,
      });
      setLogs((prev) => [{ eventType, ...res }, ...prev]);
    } catch (e: unknown) {
      setLogs((prev) => [{ eventType, error: e instanceof Error ? e.message : "Failed" }, ...prev]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-stone-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-stone-900">{t.checkoutTitle}</h1>
              <p className="font-mono text-xs text-stone-500">{t.checkoutSubtitle}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <Link
              to={APP_ROUTES.HOME}
              className="whitespace-nowrap text-xs font-medium text-stone-600 underline"
            >
              {t.backToPortal}
            </Link>
          </div>
        </div>

        <div className="grid gap-3 rounded-xl bg-stone-50 p-4 text-xs sm:grid-cols-2">
          <div className="min-w-0">
            <span className="text-stone-500">{t.checkoutOrderLabel}</span>
            <p className="break-all font-mono font-semibold text-stone-900">{order.order_number}</p>
          </div>
          <div className="min-w-0">
            <span className="text-stone-500">{t.checkoutTotalLabel}</span>
            <p className="text-base font-bold text-stone-900">{formatMoney(order.total_cents)}</p>
          </div>
          <div className="min-w-0">
            <span className="text-stone-500">{t.checkoutIntentLabel}</span>
            <p className="break-all font-mono text-stone-700">{order.intent_id}</p>
          </div>
          <div className="min-w-0">
            <span className="text-stone-500">{t.checkoutIdempotencyLabel}</span>
            <p className="break-all font-mono text-stone-700">{idemKey}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => simulate("payment.succeeded")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {t.approvePayment}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => simulate("payment.succeeded")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" /> {t.replayWebhook}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => simulate("payment.refunded", `${idemKey}-refund`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" /> {t.simulateRefund}
          </button>
          <a
            href={SEO_DEFAULTS.DEFAULT_MAILPIT_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            {t.checkMailpit} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>

        {logs.length > 0 && (
          <div className="space-y-2">
            {logs.map((entry, idx) => (
              <pre
                key={idx}
                className="max-w-full overflow-x-auto rounded-lg bg-stone-900 p-3 font-mono text-xs text-emerald-300"
              >
                {JSON.stringify(entry, null, 2)}
              </pre>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
