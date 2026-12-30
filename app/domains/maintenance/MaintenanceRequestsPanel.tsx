import React, { useState } from "react";
import { CheckCircle2, Eye, Send, ShieldOff, XCircle } from "lucide-react";
import { PHASE4C_DEFAULTS, TRACEABLE_MODULES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { MaintenanceAccessRequest } from "~/core/schemas";

interface MaintenanceRequestsPanelProps {
  requests: MaintenanceAccessRequest[];
  canManage: boolean;
  canRequest: boolean;
  busy: boolean;
  activeModule: string | null;
  onCreateRequest: (payload: {
    module_code: string;
    requested_duration_hours: number;
    reason: string;
  }) => Promise<void>;
  onApprove: (requestId: string) => Promise<void>;
  onReject: (requestId: string) => Promise<void>;
  onRevoke: (requestId: string) => Promise<void>;
  onInspect: (moduleCode: string) => void;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? iso : parsed.toLocaleString();
}

export function MaintenanceRequestsPanel({
  requests,
  canManage,
  canRequest,
  busy,
  activeModule,
  onCreateRequest,
  onApprove,
  onReject,
  onRevoke,
  onInspect,
}: MaintenanceRequestsPanelProps) {
  const { t } = useLocale();
  const [moduleCode, setModuleCode] = useState<string>(TRACEABLE_MODULES[0]);
  const [durationHours, setDurationHours] = useState<number>(
    PHASE4C_DEFAULTS.REQUEST_DURATION_HOURS
  );
  const [reason, setReason] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onCreateRequest({
      module_code: moduleCode,
      requested_duration_hours: durationHours,
      reason: reason.trim(),
    });
    setReason("");
  }

  function renderStatusBadge(effectiveStatus: string) {
    const map: Record<string, { label: string; cls: string }> = {
      pending: { label: t.maintReqStatusPending, cls: "bg-amber-50 text-amber-800" },
      approved: { label: t.maintReqStatusApproved, cls: "bg-emerald-50 text-emerald-700" },
      rejected: { label: t.maintReqStatusRejected, cls: "bg-red-50 text-red-700" },
      revoked: { label: t.maintReqStatusRevoked, cls: "bg-stone-100 text-stone-700" },
      expired: { label: t.maintReqStatusExpired, cls: "bg-stone-100 text-stone-500" },
    };
    const meta = map[effectiveStatus] ?? {
      label: effectiveStatus,
      cls: "bg-stone-100 text-stone-700",
    };
    return (
      <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${meta.cls}`}>
        {meta.label}
      </span>
    );
  }

  return (
    <section
      data-testid="maintenance-requests-panel"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5"
    >
      <div>
        <h2 className="text-sm font-bold text-stone-900">{t.maintReqSectionTitle}</h2>
        <p className="mt-0.5 text-xs text-stone-500">{t.maintReqSectionSubtitle}</p>
      </div>

      {canRequest && (
        <form
          onSubmit={handleSubmit}
          data-testid="create-access-request-form"
          className="grid gap-3 rounded-lg border border-stone-200 bg-stone-50 p-4 sm:grid-cols-3"
        >
          <label className="space-y-1 text-xs">
            <span className="font-medium text-stone-700">{t.maintReqModuleLabel}</span>
            <select
              value={moduleCode}
              onChange={(e) => setModuleCode(e.target.value)}
              data-testid="request-module-select"
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {TRACEABLE_MODULES.map((mod) => (
                <option key={mod} value={mod}>
                  {mod}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-stone-700">{t.maintReqDurationHoursLabel}</span>
            <input
              type="number"
              min={1}
              max={720}
              value={durationHours}
              onChange={(e) => setDurationHours(Number(e.target.value) || 24)}
              data-testid="request-duration-input"
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs sm:col-span-3">
            <span className="font-medium text-stone-700">{t.maintReqReasonLabel}</span>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t.maintReqReasonPlaceholder}
              data-testid="request-reason-input"
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </label>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={busy}
              data-testid="submit-access-request-btn"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {t.maintReqSubmitBtn}
            </button>
          </div>
        </form>
      )}

      {requests.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-200 p-4 text-center text-xs text-stone-500">
          {t.maintReqEmpty}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] uppercase text-stone-500">
                <th className="py-2 pr-3">{t.maintColTechnician}</th>
                <th className="py-2 pr-3">{t.maintColModule}</th>
                <th className="py-2 pr-3">{t.maintColReason}</th>
                <th className="py-2 pr-3">{t.maintColStatus}</th>
                <th className="py-2 pr-3">{t.maintColExpires}</th>
                <th className="py-2 text-right">{t.maintColActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {requests.map((req) => (
                <tr key={req.id} data-testid={`request-row-${req.id}`}>
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-stone-900">{req.technician_name}</p>
                    <p className="font-mono text-[11px] text-stone-500">{req.technician_email}</p>
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-teal-800">
                    {req.module_code}
                  </td>
                  <td className="max-w-xs py-2.5 pr-3 text-stone-600">{req.reason || "—"}</td>
                  <td className="py-2.5 pr-3">{renderStatusBadge(req.effective_status)}</td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-stone-600">
                    {formatDate(req.expires_at)}
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      {req.effective_status === "approved" && (
                        <button
                          type="button"
                          onClick={() => onInspect(req.module_code)}
                          data-testid={`inspect-module-${req.module_code}`}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold ${
                            activeModule === req.module_code
                              ? "bg-teal-700 text-white"
                              : "border border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100"
                          }`}
                        >
                          <Eye className="h-3 w-3" />
                          {t.maintReqInspectBtn}
                        </button>
                      )}
                      {canManage && req.effective_status === "pending" && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onApprove(req.id)}
                            data-testid={`approve-request-${req.id}`}
                            className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {t.maintReqApproveBtn}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onReject(req.id)}
                            data-testid={`reject-request-${req.id}`}
                            className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <XCircle className="h-3 w-3" />
                            {t.maintReqRejectBtn}
                          </button>
                        </>
                      )}
                      {canManage && req.effective_status === "approved" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onRevoke(req.id)}
                          data-testid={`revoke-request-${req.id}`}
                          className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                        >
                          <ShieldOff className="h-3 w-3" />
                          {t.maintReqRevokeBtn}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
