import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { Building2, MapPin, Plus } from "lucide-react";
import { branchesApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function BranchesAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.BRANCHES_MANAGE);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [managerName, setManagerName] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setBranches(await branchesApi.list(token));
  }, [token]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    try {
      await branchesApi.create(token, {
        code: code.toUpperCase(),
        name,
        city,
        address,
        manager_name: managerName,
      });
      setCode("");
      setName("");
      setCity("");
      setAddress("");
      setManagerName("");
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create branch");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.branchesTitle}</h1>
          <p className="text-xs text-stone-500">{t.branchesSubtitle}</p>
        </div>
        <span className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-mono text-xs text-stone-700">
          quota: {branches.length} / {dashboard.company.max_branches} ({dashboard.company.plan_code}
          )
        </span>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          {branches.map((b) => (
            <div key={b.id} className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-teal-800">{b.code}</span>
                {b.is_headquarters && (
                  <span className="rounded bg-stone-900 px-2 py-0.5 font-mono text-[10px] text-white">
                    HQ
                  </span>
                )}
              </div>
              <h3 className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                <Building2 className="h-4 w-4 text-stone-400" />
                {b.name}
              </h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-stone-600">
                <MapPin className="h-3.5 w-3.5 text-stone-400" />
                {b.city} — {b.address}
              </p>
              <p className="mt-2 text-xs text-stone-500">Manager: {b.manager_name || "—"}</p>
            </div>
          ))}
        </div>

        {canManage && (
          <form
            onSubmit={onCreate}
            className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-4"
          >
            <h2 className="text-sm font-semibold text-stone-900">{t.addBranch}</h2>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code (e.g. DN-03)"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
            />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Branch Name"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street Address"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
            <input
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              placeholder="Branch Manager Name"
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" /> {t.addBranch}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
