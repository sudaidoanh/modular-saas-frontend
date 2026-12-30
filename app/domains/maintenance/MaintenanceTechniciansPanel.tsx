import React, { useState } from "react";
import { Clock, ShieldOff, UserPlus } from "lucide-react";
import { PHASE4C_DEFAULTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { MaintenanceTechnician } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";

interface MaintenanceTechniciansPanelProps {
  technicians: MaintenanceTechnician[];
  busy: boolean;
  onCreate: (payload: {
    email: string;
    full_name: string;
    password: string;
    ttl_days: number;
    notes: string;
  }) => Promise<void>;
  onExtend: (userId: string, ttlDays: number) => Promise<void>;
  onRevoke: (userId: string) => Promise<void>;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? iso : parsed.toLocaleString();
}

export function MaintenanceTechniciansPanel({
  technicians,
  busy,
  onCreate,
  onExtend,
  onRevoke,
}: MaintenanceTechniciansPanelProps) {
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [ttlDays, setTtlDays] = useState<number>(PHASE4C_DEFAULTS.TECH_TTL_DAYS);
  const [notes, setNotes] = useState("");
  const [extendDaysByUser, setExtendDaysByUser] = useState<Record<string, number>>({});
  const [revokeTarget, setRevokeTarget] = useState<MaintenanceTechnician | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onCreate({
      email: email.trim(),
      full_name: fullName.trim(),
      password,
      ttl_days: ttlDays,
      notes: notes.trim(),
    });
    setEmail("");
    setFullName("");
    setPassword("");
    setTtlDays(PHASE4C_DEFAULTS.TECH_TTL_DAYS);
    setNotes("");
  }

  return (
    <section
      data-testid="maintenance-technicians-panel"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5"
    >
      <div>
        <h2 className="text-sm font-bold text-stone-900">{t.maintTechSectionTitle}</h2>
        <p className="mt-0.5 text-xs text-stone-500">{t.maintTechSectionSubtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        data-testid="create-technician-form"
        className="grid gap-3 rounded-lg border border-stone-200 bg-stone-50 p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <label className="space-y-1 text-xs">
          <span className="font-medium text-stone-700">{t.maintTechEmailLabel}</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tech@kuro.dev"
            data-testid="tech-email-input"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-stone-700">{t.maintTechFullNameLabel}</span>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="External Trace Engineer"
            data-testid="tech-fullname-input"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-stone-700">{t.maintTechPasswordLabel}</span>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min 8 chars"
            data-testid="tech-password-input"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-stone-700">{t.maintTechTtlDaysLabel}</span>
          <input
            type="number"
            required
            min={PHASE4C_DEFAULTS.MIN_TECH_TTL_DAYS}
            max={PHASE4C_DEFAULTS.MAX_TECH_TTL_DAYS}
            value={ttlDays}
            onChange={(e) => setTtlDays(Number(e.target.value) || PHASE4C_DEFAULTS.TECH_TTL_DAYS)}
            data-testid="tech-ttl-input"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-stone-700">{t.maintTechNotesLabel}</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Order sync trace"
            data-testid="tech-notes-input"
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </label>
        <div className="flex items-end sm:col-span-2 lg:col-span-5">
          <button
            type="submit"
            disabled={busy}
            data-testid="create-tech-submit-btn"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            <UserPlus className="h-3.5 w-3.5" />
            {t.maintCreateTechBtn}
          </button>
        </div>
      </form>

      {technicians.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-200 p-4 text-center text-xs text-stone-500">
          {t.maintTechEmpty}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] uppercase text-stone-500">
                <th className="py-2 pr-3">{t.maintColTechnician}</th>
                <th className="py-2 pr-3">{t.maintColStatus}</th>
                <th className="py-2 pr-3">{t.maintColExpires}</th>
                <th className="py-2 text-right">{t.maintColActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {technicians.map((tech) => {
                const statusBadge = tech.is_revoked
                  ? { label: t.maintTechStatusRevoked, cls: "bg-red-50 text-red-700" }
                  : tech.is_expired
                    ? { label: t.maintTechStatusExpired, cls: "bg-amber-50 text-amber-800" }
                    : { label: t.maintTechStatusActive, cls: "bg-emerald-50 text-emerald-700" };
                const nextDays = extendDaysByUser[tech.user_id] ?? PHASE4C_DEFAULTS.TECH_TTL_DAYS;
                return (
                  <tr key={tech.user_id} data-testid={`tech-row-${tech.user_id}`}>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-stone-900">{tech.full_name}</p>
                      <p className="font-mono text-[11px] text-stone-500">{tech.email}</p>
                      {tech.notes && <p className="text-[11px] text-stone-500">{tech.notes}</p>}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-stone-600">
                      {formatDate(tech.expires_at)}
                    </td>
                    <td className="py-2.5 text-right">
                      {!tech.is_revoked && tech.status !== "revoked" && (
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <input
                            type="number"
                            min={PHASE4C_DEFAULTS.MIN_TECH_TTL_DAYS}
                            max={PHASE4C_DEFAULTS.MAX_TECH_TTL_DAYS}
                            value={nextDays}
                            onChange={(e) =>
                              setExtendDaysByUser((prev) => ({
                                ...prev,
                                [tech.user_id]: Number(e.target.value) || 1,
                              }))
                            }
                            aria-label={t.maintTechTtlDaysLabel}
                            className="w-14 rounded border border-stone-300 px-1.5 py-1 text-center text-xs"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onExtend(tech.user_id, nextDays)}
                            data-testid={`extend-tech-${tech.user_id}`}
                            className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                          >
                            <Clock className="h-3 w-3" />
                            {t.maintTechExtendBtn}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setRevokeTarget(tech)}
                            data-testid={`revoke-tech-${tech.user_id}`}
                            className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <ShieldOff className="h-3 w-3" />
                            {t.maintTechRevokeBtn}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDangerModal
        open={Boolean(revokeTarget)}
        title={t.maintTechRevokeTitle}
        description={
          revokeTarget ? `${t.maintTechRevokeDesc} (${revokeTarget.email})` : t.maintTechRevokeDesc
        }
        confirmLabel={t.maintTechRevokeBtn}
        loading={busy}
        onConfirm={async () => {
          if (!revokeTarget) return;
          const targetId = revokeTarget.user_id;
          await onRevoke(targetId);
          setRevokeTarget(null);
        }}
        onCancel={() => setRevokeTarget(null)}
      />
    </section>
  );
}
