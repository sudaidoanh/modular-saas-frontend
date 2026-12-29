import React, { useState } from "react";
import { useOutletContext } from "react-router";
import { Plus, SearchCheck } from "lucide-react";
import { lookupApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function LookupAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { reloadDashboard } = useOutletContext<AdminOutletContext>();
  const [recordCode, setRecordCode] = useState("");
  const [category, setCategory] = useState("certificate");
  const [subjectName, setSubjectName] = useState("");
  const [summary, setSummary] = useState("");
  const [feeDollars, setFeeDollars] = useState("3.50");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setMsg("");
    try {
      await lookupApi.createRecord(token, {
        record_code: recordCode.toUpperCase(),
        category,
        subject_name: subjectName,
        status_badge: "verified",
        summary,
        full_payload: {
          issued_by: "Company Verification Office",
          verified_at: new Date().toISOString(),
        },
        query_fee_cents: Math.round(Number(feeDollars) * 100),
      });
      setMsg(`Published paid lookup record ${recordCode.toUpperCase()} on Company Portal.`);
      setRecordCode("");
      setSubjectName("");
      setSummary("");
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to publish lookup record");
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

      <form
        onSubmit={onCreate}
        className="max-w-xl space-y-3 rounded-xl border border-stone-200 bg-white p-6"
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
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" /> {t.lookupCreateRecord}
        </button>
      </form>
    </div>
  );
}
