import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Lock, Search, SearchCheck } from "lucide-react";
import { lookupApi, portalApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, PAGINATION, PAGINATION_LIMITS, SEO_DEFAULTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { LookupPreview, PortalBundle } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { TenantPublicShell } from "./TenantPublicShell";

export interface PublicLookupViewProps {
  initialPortal: PortalBundle | null;
  initialRecords: LookupPreview[];
  initialTotal: number;
  initialQuery?: string;
  initialCategory?: string;
  initialPage?: number;
  initialPageSize?: number;
}

export function PublicLookupView({
  initialPortal,
  initialRecords,
  initialTotal,
  initialQuery = "",
  initialCategory = "",
  initialPage = 1,
  initialPageSize = PAGINATION.STOREFRONT_PRODUCTS_PAGE_SIZE,
}: PublicLookupViewProps) {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const navigate = useNavigate();

  const [portal, setPortal] = useState(initialPortal);
  const [records, setRecords] = useState(initialRecords);
  const [total, setTotal] = useState(initialTotal);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [requesterEmail, setRequesterEmail] = useState(user?.email || "");
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [loading, setLoading] = useState(false);
  const [busyCode, setBusyCode] = useState("");
  const [error, setError] = useState("");

  const companySlug = portal?.company.slug || initialPortal?.company.slug;
  const mountedRef = useRef(false);
  const loadedLocaleRef = useRef<string>(locale);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!companySlug) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    lookupApi
      .listPublicPaginated(companySlug, {
        q: searchQuery.trim() || undefined,
        category: category || undefined,
        lang: locale,
        page,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setRecords(res.items);
          setTotal(res.total);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Load failed");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companySlug, searchQuery, category, locale, page, pageSize]);

  useEffect(() => {
    if (loadedLocaleRef.current === locale || !companySlug) return;
    loadedLocaleRef.current = locale;
    let cancelled = false;
    portalApi
      .publicPortal(companySlug, locale)
      .then((next) => !cancelled && setPortal(next))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [locale, companySlug]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set([...initialRecords, ...records].map((r) => r.category).filter(Boolean))
      ).sort(),
    [initialRecords, records]
  );

  async function handlePayAndUnlock(recordCode: string) {
    setBusyCode(recordCode);
    setError("");
    try {
      const email = requesterEmail.trim() || user?.email || "guest@example.com";
      const lo = await lookupApi.createOrder({ record_code: recordCode, requester_email: email });
      navigate(APP_ROUTES.CHECKOUT, {
        state: {
          flowType: "lookup",
          brand: portal?.ui_config.brand_name,
          order: {
            order_id: lo.lookup_order_id,
            order_number: lo.record_code,
            intent_id: lo.intent_id,
            total_cents: lo.fee_cents,
            customer_email: email,
          },
        },
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Paid lookup failed");
    } finally {
      setBusyCode("");
    }
  }

  if (!portal) {
    return (
      <div className="mx-auto max-w-xl p-10 text-center text-sm text-stone-600">
        {t.recordNotFound}
      </div>
    );
  }

  const accent = portal.ui_config.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;

  return (
    <TenantPublicShell portal={portal} activePath={APP_ROUTES.PUBLIC_LOOKUP}>
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex items-center gap-2.5">
            <SearchCheck className="h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-stone-900">
                {t.publicLookupTitle}
              </h1>
              <p className="mt-0.5 text-xs text-stone-500">{t.publicLookupSubtitle}</p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={t.publicLookupSearchPlaceholder}
                aria-label={t.publicLookupSearchPlaceholder}
                className="w-full rounded-full border border-stone-300 bg-white py-1.5 pr-3 pl-8 text-xs text-stone-800 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none"
              />
            </div>
            <input
              type="email"
              value={requesterEmail}
              onChange={(e) => setRequesterEmail(e.target.value)}
              placeholder={t.lookupEmailPlaceholder}
              aria-label={t.lookupEmailPlaceholder}
              className="w-full rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none sm:w-52"
            />
          </div>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {["", ...categories].map((cat) => (
              <button
                key={cat || "all"}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
                  category === cat
                    ? cat === ""
                      ? "bg-stone-900 text-white"
                      : "text-white"
                    : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                }`}
                style={category === cat && cat !== "" ? { backgroundColor: accent } : undefined}
              >
                {cat || t.allCategories}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {records.length === 0 ? (
          <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
            {loading ? t.loadingRecord : t.publicLookupEmpty}
          </div>
        ) : (
          <div
            className={`grid gap-4 md:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-70" : ""}`}
          >
            {records.map((rec) => (
              <div
                key={rec.record_code}
                className="flex min-w-0 flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-teal-800">
                      {rec.record_code}
                    </span>
                    <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-700">
                      {rec.category} · {rec.status_badge}
                    </span>
                  </div>
                  <h2 className="mt-2 text-sm font-semibold text-stone-900">{rec.subject_name}</h2>
                  <p className="mt-1 text-xs text-stone-600">{rec.summary}</p>
                  {rec.description && (
                    <p className="mt-1.5 text-xs text-stone-500">{rec.description}</p>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-stone-800">
                    <Lock className="h-3.5 w-3.5 text-stone-400" />
                    {formatMoney(rec.query_fee_cents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePayAndUnlock(rec.record_code)}
                    disabled={busyCode === rec.record_code}
                    className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                    style={{ backgroundColor: accent }}
                  >
                    {t.lookupUnlockBtn}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <PaginationBar
          page={page}
          pageSize={pageSize}
          total={total}
          maxPage={PAGINATION_LIMITS.MAX_PAGE}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </section>
    </TenantPublicShell>
  );
}
