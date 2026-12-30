import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { AlertTriangle, Download, Play, Upload } from "lucide-react";
import { jobsApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PAGINATION, PAGINATION_LIMITS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { JobsResponse } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function AsyncJobsView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const [data, setData] = useState<JobsResponse | null>(null);
  const [totalJobs, setTotalJobs] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    const res = await jobsApi.listPaginated(token, { page, pageSize });
    setData({ cloud_provider: res.cloud_provider, jobs: res.items, dlq: res.dlq });
    setTotalJobs(res.total);
  }, [token, page, pageSize]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function uploadSampleCsv(corrupt: boolean) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const content = corrupt
        ? "sku,name,description,price_cents,stock_qty\n,Corrupt Row For DLQ,Negative price,-100,1\n"
        : `sku,name,description,price_cents,stock_qty\nCSV-${Date.now().toString().slice(-4)},Cloud Imported Edition,Via ${dashboard.cloud.provider},12900,15\n`;
      const fd = new FormData();
      fd.append(
        "file",
        new Blob([content], { type: "text/csv" }),
        corrupt ? "bad-rows.csv" : "batch-import.csv"
      );
      const res = await jobsApi.importProducts(token, fd);
      setMsg(`Uploaded to ${res.storage_location} (msg=${res.message_id})`);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function triggerExport() {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      const res = await jobsApi.exportOrders(token);
      setMsg(`Export queued (msg=${res.message_id})`);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(false);
    }
  }

  async function runWorker() {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      const res = await jobsApi.processWorker(token);
      setMsg(`Processed ${res.processed.length}, DLQ ${res.dead_lettered.length}`);
      await load();
      await reloadDashboard();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Worker failed");
    } finally {
      setBusy(false);
    }
  }

  async function downloadCsv(jobId: string) {
    if (!token) return;
    const blob = await jobsApi.downloadExportBlob(token, dashboard.company.slug, jobId);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${jobId.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{t.jobsTitle}</h1>
        <p className="font-mono text-xs text-teal-800">
          cloud_provider={data?.cloud_provider || dashboard.cloud.provider}
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          disabled={busy}
          onClick={() => uploadSampleCsv(false)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Upload className="h-3.5 w-3.5" /> {t.enqueueValidCsv}
        </button>
        <button
          disabled={busy}
          onClick={() => uploadSampleCsv(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900"
        >
          <AlertTriangle className="h-3.5 w-3.5" /> {t.enqueueCorruptCsv}
        </button>
        <button
          disabled={busy}
          onClick={triggerExport}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800"
        >
          <Download className="h-3.5 w-3.5" /> {t.enqueueExport}
        </button>
        <button
          disabled={busy}
          onClick={runWorker}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Play className="h-3.5 w-3.5" /> {t.runWorker}
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3">Job</th>
              <th className="px-4 py-3">Lane / Cloud</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Artifact</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {(data?.jobs || []).map((j) => (
              <tr key={j.id}>
                <td className="px-4 py-3 font-mono font-medium text-stone-900">{j.job_type}</td>
                <td className="px-4 py-3 font-mono text-stone-600">
                  {j.queue_lane} · {j.cloud_provider}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                      j.status === "completed"
                        ? "bg-emerald-50 text-emerald-800"
                        : j.status === "dead_lettered"
                          ? "bg-red-50 text-red-700"
                          : "bg-stone-100 text-stone-700"
                    }`}
                  >
                    {j.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {j.error_message ? (
                    <span className="text-red-700">{j.error_message}</span>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[11px] text-stone-600">
                        {JSON.stringify(j.summary_json)}
                      </span>
                      {j.job_type === "export_orders" && j.status === "completed" && (
                        <button
                          onClick={() => downloadCsv(j.id)}
                          className="rounded border border-stone-300 px-2 py-0.5 text-[11px] font-medium"
                        >
                          CSV
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={totalJobs}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />
    </div>
  );
}
