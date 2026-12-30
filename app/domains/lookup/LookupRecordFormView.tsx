import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { generateIdempotencyKey, isConflictError, lookupApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationsMap } from "~/core/schemas";
import { LocalizedFieldsInput } from "~/core/ui/LocalizedFieldsInput";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface LookupRecordFormViewProps {
  mode: "create" | "edit";
}

const DEFAULT_DETAILS_JSON = JSON.stringify({ issued_by: "Company Verification Office" }, null, 2);

export function LookupRecordFormView({ mode }: LookupRecordFormViewProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [recordCode, setRecordCode] = useState("");
  const [category, setCategory] = useState("certificate");
  const [subjectName, setSubjectName] = useState("");
  const [statusBadge, setStatusBadge] = useState("verified");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [translations, setTranslations] = useState<TranslationsMap>({});
  const [feeDollars, setFeeDollars] = useState("3.50");
  const [detailsJson, setDetailsJson] = useState(DEFAULT_DETAILS_JSON);
  const [versionLock, setVersionLock] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("lookup-create")
  );
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  const resetCreateKey = () => {
    if (mode === "create") {
      setIdempotencyKey(generateIdempotencyKey("lookup-create"));
    }
  };

  const loadRecord = useCallback(async () => {
    if (!token || mode !== "edit" || !id) return;
    setLoading(true);
    setError("");
    setStaleConflict(false);
    try {
      const rec = await lookupApi.getRecordById(token, id);
      setRecordCode(rec.record_code);
      setCategory(rec.category);
      setSubjectName(rec.subject_name);
      setStatusBadge(rec.status_badge);
      setSummary(rec.summary);
      setDescription(rec.description || "");
      setTranslations(rec.translations ?? {});
      setFeeDollars((rec.query_fee_cents / 100).toFixed(2));
      setDetailsJson(JSON.stringify(rec.details, null, 2));
      setVersionLock(rec.version_lock);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load lookup record");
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
    setError("");
    setStaleConflict(false);

    let parsedDetails: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(detailsJson || "{}");
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        setError("Details must be a valid JSON object");
        return;
      }
      parsedDetails = parsed as Record<string, unknown>;
    } catch {
      setError("Details must be valid JSON");
      return;
    }

    setSaving(true);
    const feeCents = Math.round(Number(feeDollars) * 100);

    try {
      if (mode === "create") {
        await lookupApi.createRecord(
          token,
          {
            record_code: recordCode.trim().toUpperCase(),
            category: category.trim(),
            subject_name: subjectName.trim(),
            status_badge: statusBadge.trim() || "verified",
            summary: summary.trim(),
            description: description.trim(),
            translations,
            details: parsedDetails,
            query_fee_cents: feeCents,
          },
          idempotencyKey
        );
        setIdempotencyKey(generateIdempotencyKey("lookup-create"));
      } else if (id) {
        await lookupApi.updateRecord(token, id, {
          category: category.trim(),
          subject_name: subjectName.trim(),
          status_badge: statusBadge.trim(),
          summary: summary.trim(),
          description: description.trim(),
          translations,
          query_fee_cents: feeCents,
          details: parsedDetails,
          version_lock: versionLock,
        });
      }
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_LOOKUP);
    } catch (err: unknown) {
      if (mode === "edit" && isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to save lookup record");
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
            to={APP_ROUTES.ADMIN_LOOKUP}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-stone-900">
            {mode === "create" ? t.createLookupRecordTitle : t.editLookupRecordTitle}
          </h1>
        </div>
        {mode === "edit" && (
          <div className="flex items-center gap-2">
            {recordCode && (
              <span className="rounded-lg bg-stone-100 px-2.5 py-1 font-mono text-xs font-semibold text-stone-700">
                {recordCode}
              </span>
            )}
            <span
              data-testid="lookup-form-version"
              className="rounded-lg bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800"
            >
              {t.versionLockLabel}: v{versionLock}
            </span>
          </div>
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
            {mode === "create" && (
              <div>
                <label
                  htmlFor="lookup-record-code"
                  className="mb-1 block text-xs font-medium text-stone-700"
                >
                  Record Code
                </label>
                <input
                  id="lookup-record-code"
                  value={recordCode}
                  onChange={(e) => {
                    setRecordCode(e.target.value);
                    resetCreateKey();
                  }}
                  placeholder="CERT-2026-09"
                  required
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="lookup-category"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Category
              </label>
              <input
                id="lookup-category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  resetCreateKey();
                }}
                placeholder="certificate / warranty"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="lookup-status-badge"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Status Badge
              </label>
              <input
                id="lookup-status-badge"
                value={statusBadge}
                onChange={(e) => {
                  setStatusBadge(e.target.value);
                  resetCreateKey();
                }}
                placeholder="verified"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="lookup-query-fee"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Query Fee (USD)
              </label>
              <input
                id="lookup-query-fee"
                type="number"
                step="0.01"
                min="0"
                value={feeDollars}
                onChange={(e) => {
                  setFeeDollars(e.target.value);
                  resetCreateKey();
                }}
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="lookup-subject-name"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              Subject Name
            </label>
            <input
              id="lookup-subject-name"
              value={subjectName}
              onChange={(e) => {
                setSubjectName(e.target.value);
                resetCreateKey();
              }}
              placeholder="Authenticity Batch #99"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label
              htmlFor="lookup-summary"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              Summary
            </label>
            <textarea
              id="lookup-summary"
              rows={2}
              value={summary}
              onChange={(e) => {
                setSummary(e.target.value);
                resetCreateKey();
              }}
              placeholder="Public teaser summary shown before payment"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label
              htmlFor="lookup-description"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              {t.lookupDescriptionLabel}
            </label>
            <textarea
              id="lookup-description"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                resetCreateKey();
              }}
              placeholder="Detailed record description"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label
              htmlFor="lookup-details-json"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              Details (JSON)
            </label>
            <textarea
              id="lookup-details-json"
              rows={4}
              value={detailsJson}
              onChange={(e) => {
                setDetailsJson(e.target.value);
                resetCreateKey();
              }}
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
            />
          </div>

          <LocalizedFieldsInput
            value={translations}
            onChange={(next) => {
              setTranslations(next);
              resetCreateKey();
            }}
            fields={[
              { key: "subject_name", label: "Subject Name", placeholder: subjectName },
              { key: "summary", label: "Summary", placeholder: summary },
              {
                key: "description",
                label: t.lookupDescriptionLabel,
                multiline: true,
                placeholder: description,
              },
            ]}
          />

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4">
            <Link
              to={APP_ROUTES.ADMIN_LOOKUP}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.actionCancel}
            </Link>
            <button
              type="submit"
              disabled={saving}
              data-testid="submit-lookup-form"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? t.saving : mode === "create" ? t.lookupCreateRecord : t.actionSave}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
