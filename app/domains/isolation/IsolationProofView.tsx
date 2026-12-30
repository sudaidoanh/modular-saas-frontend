import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import { isolationApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { IsolationProof } from "~/core/schemas";

export function IsolationProofCard({ proof }: { proof: IsolationProof }) {
  const { t } = useLocale();
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-semibold text-stone-500">{t.layer1Schema}</span>
          {proof.layer_1_schema.passed ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-red-600" />
          )}
        </div>
        <p className="mt-2 font-mono text-sm font-bold text-stone-900">
          {proof.layer_1_schema.schema_name}
        </p>
        <p className="mt-1 font-mono text-xs text-stone-500">
          search_path: {proof.layer_1_schema.active_search_path}
        </p>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-semibold text-stone-500">{t.layer2Role}</span>
          {proof.layer_2_db_role.passed ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-red-600" />
          )}
        </div>
        <p className="mt-2 font-mono text-sm font-bold text-stone-900">
          {proof.layer_2_db_role.current_user}
        </p>
        <p className="mt-1 font-mono text-xs text-stone-500">
          rolsuper={String(proof.layer_2_db_role.rolsuper)} · rolbypassrls=
          {String(proof.layer_2_db_role.rolbypassrls)}
        </p>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-semibold text-stone-500">{t.layer3Rls}</span>
          {proof.layer_3_force_rls.passed ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-red-600" />
          )}
        </div>
        <p className="mt-2 text-xs text-stone-700">
          Own company branches:{" "}
          <strong>{proof.layer_3_force_rls.own_company_visible_branches}</strong>
        </p>
        <p className="mt-0.5 text-xs text-emerald-700">
          Spoofed SELECT:{" "}
          <strong>{proof.layer_3_force_rls.spoofed_company_visible_branches} rows</strong>
        </p>
        <p className="mt-0.5 text-xs text-emerald-700">
          Cross-company INSERT blocked:{" "}
          <strong>{String(proof.layer_3_force_rls.cross_company_write_blocked)}</strong>
        </p>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-5 md:col-span-3">
        <h2 className="text-sm font-semibold text-stone-900">
          {t.rlsAuditTitle} ({proof.layer_3_force_rls.tables.length})
        </h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {proof.layer_3_force_rls.tables.map((tbl) => (
            <div
              key={tbl.table_name}
              className="flex items-center justify-between gap-2 overflow-hidden rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs"
            >
              <span className="truncate" title={tbl.table_name}>
                {tbl.table_name}
              </span>
              <span className="shrink-0 text-emerald-700">{tbl.rls_forced ? "FORCED" : "OFF"}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function IsolationProofView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const [proof, setProof] = useState<IsolationProof | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);

  const runCheck = useCallback(async () => {
    if (!token) return;
    setRunning(true);
    setError("");
    try {
      setProof(await isolationApi.proof(token));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Isolation check failed");
    } finally {
      setRunning(false);
    }
  }, [token]);

  useEffect(() => {
    runCheck();
  }, [runCheck]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.isolationTitle}</h1>
          <p className="text-xs text-stone-500">{t.isolationSubtitle}</p>
        </div>
        <button
          onClick={runCheck}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${running ? "animate-spin" : ""}`} /> {t.rerunProbe}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {proof && <IsolationProofCard proof={proof} />}
    </div>
  );
}
