import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { Pencil, Plus, SearchCheck, Trash2 } from "lucide-react";
import { lookupApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { LookupAdminRecord } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface LookupDraft {
  subject_name: string;
  summary: string;
  status_badge: string;
  query_fee_cents: string;
  detailsJson: string;
}

export function LookupAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.LOOKUP_MANAGE);

  const [records, setRecords] = useState<LookupAdminRecord[]>([]);
  const [recordCode, setRecordCode] = useState("");
  const [category, setCategory] = useState("certificate");
  const [subjectName, setSubjectName] = useState("");
  const [summary, setSummary] = useState("");
  const [feeDollars, setFeeDollars] = useState("3.50");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<LookupDraft>({
    subject_name: "",
    summary: "",
    status_badge: "verified",
    query_fee_cents: "0",
    detailsJson: "{}",
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token || !canManage) return;
    setRecords(await lookupApi.listAdminRecords(token));
  }, [token, canManage]);

  useEffect(() => {
    if (!canManage) return;
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [canManage, load]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setMsg("");
    try {
      const normalizedCode = recordCode.trim().toUpperCase();
      await lookupApi.createRecord(token, {
        record_code: normalizedCode,
        category,
        subject_name: subjectName,
        status_badge: "verified",
        summary,
        details: {
          issued_by: "Company Verification Office",
          verified_at: new Date().toISOString(),
        },
        query_fee_cents: Math.round(Number(feeDollars) * 100),
      });
      setMsg(`Published paid lookup record ${normalizedCode} on Company Portal.`);
      setRecordCode("");
      setSubjectName("");
      setSummary("");
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to publish lookup record");
    }
  }

  function startEdit(rec: LookupAdminRecord) {
    setError("");
    setMsg("");
    setEditingId(rec.id);
    setEditDraft({
      subject_name: rec.subject_name,
      summary: rec.summary,
      status_badge: rec.status_badge,
      query_fee_cents: String(rec.query_fee_cents),
      detailsJson: JSON.stringify(rec.details, null, 2),
    });
  }

  async function onSaveEdit(e: React.FormEvent, recId: string) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setMsg("");

    let parsedDetails: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(editDraft.detailsJson || "{}");
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        setError("Details must be a valid JSON object");
        return;
      }
      parsedDetails = parsed as Record<string, unknown>;
    } catch {
      setError("Details must be valid JSON");
      return;
    }

    setBusyId(recId);
    try {
      await lookupApi.updateRecord(token, recId, {
        subject_name: editDraft.subject_name,
        summary: editDraft.summary,
        status_badge: editDraft.status_badge,
        query_fee_cents: Math.round(Number(editDraft.query_fee_cents)),
        details: parsedDetails,
      });
      setEditingId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update lookup record");
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete(recId: string) {
    if (!token) return;
    setBusyId(recId);
    setError("");
    setMsg("");
    try {
      await lookupApi.deleteRecord(token, recId);
      if (editingId === recId) setEditingId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete lookup record");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{t.lookupAdminTitle}</h1>
        <p className="text-xs text-stone-500">{t.lookupAdminSubtitle}</p>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className={`space-y-3 ${canManage ? "lg:col-span-7" : "lg:col-span-12"}`}>
          {records.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-6 text-xs text-stone-500">
              No lookup records published yet.
            </div>
          ) : (
            records.map((rec) => {
              const isEditing = canManage && editingId === rec.id;
              const isBusy = busyId === rec.id;

              return (
                <article
                  key={rec.id}
                  className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-800">
                        {rec.record_code}
                      </span>
                      <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] text-stone-600">
                        {rec.category}
                      </span>
                      <span
                        data-testid={`lookup-status-${rec.id}`}
                        className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700"
                      >
                        {rec.status_badge}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-stone-900">
                      {formatMoney(rec.query_fee_cents)}
                    </span>
                  </div>

                  {isEditing ? (
                    <form onSubmit={(e) => onSaveEdit(e, rec.id)} className="mt-3 space-y-2.5">
                      <input
                        aria-label={`Edit subject_name for ${rec.record_code}`}
                        value={editDraft.subject_name}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, subject_name: e.target.value }))
                        }
                        required
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                      />
                      <textarea
                        rows={2}
                        aria-label={`Edit summary for ${rec.record_code}`}
                        value={editDraft.summary}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, summary: e.target.value }))
                        }
                        required
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          aria-label={`Edit status_badge for ${rec.record_code}`}
                          value={editDraft.status_badge}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, status_badge: e.target.value }))
                          }
                          required
                          className="rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
                        />
                        <input
                          type="number"
                          min={0}
                          aria-label={`Edit query_fee_cents for ${rec.record_code}`}
                          value={editDraft.query_fee_cents}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, query_fee_cents: e.target.value }))
                          }
                          required
                          className="rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <textarea
                        rows={4}
                        aria-label={`Edit details JSON for ${rec.record_code}`}
                        value={editDraft.detailsJson}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, detailsJson: e.target.value }))
                        }
                        required
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
                      />
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          data-testid={`save-lookup-${rec.id}`}
                          disabled={isBusy}
                          className="rounded-lg bg-stone-900 px-3 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                        >
                          {t.actionSave}
                        </button>
                        <button
                          type="button"
                          data-testid={`cancel-lookup-${rec.id}`}
                          disabled={isBusy}
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-stone-300 px-3 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          {t.actionCancel}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <h3 className="mt-2 text-sm font-semibold text-stone-900">
                        {rec.subject_name}
                      </h3>
                      <p className="mt-1 text-xs text-stone-600">{rec.summary}</p>
                      <pre className="mt-2 overflow-x-auto rounded-lg bg-stone-50 p-2.5 font-mono text-[11px] text-stone-700">
                        {JSON.stringify(rec.details, null, 2)}
                      </pre>
                      {canManage && (
                        <div className="mt-3 flex items-center gap-2 border-t border-stone-100 pt-3">
                          <button
                            type="button"
                            data-testid={`edit-lookup-${rec.id}`}
                            disabled={isBusy}
                            onClick={() => startEdit(rec)}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                          >
                            <Pencil className="h-3 w-3" /> {t.actionEdit}
                          </button>
                          <button
                            type="button"
                            data-testid={`delete-lookup-${rec.id}`}
                            aria-label={`Delete lookup record ${rec.record_code}`}
                            disabled={isBusy}
                            onClick={() => onDelete(rec.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" /> {t.actionDelete}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })
          )}
        </div>

        {canManage && (
          <form
            onSubmit={onCreate}
            className="h-fit space-y-3 rounded-xl border border-stone-200 bg-white p-6 lg:col-span-5"
          >
            <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
              <SearchCheck className="h-4 w-4 text-teal-700" />
              {t.lookupCreateRecord}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                value={recordCode}
                onChange={(e) => setRecordCode(e.target.value)}
                placeholder="CERT-2026-09"
                required
                className="rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
              />
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="certificate / warranty"
                required
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
              />
            </div>
            <input
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="Subject Name (e.g. Authenticity Batch #99)"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Public teaser summary shown before payment"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
            <div>
              <label className="mb-1 block text-xs text-stone-600">Query Fee (USD)</label>
              <input
                type="number"
                step="0.01"
                value={feeDollars}
                onChange={(e) => setFeeDollars(e.target.value)}
                className="w-36 rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
              />
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> {t.lookupCreateRecord}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
