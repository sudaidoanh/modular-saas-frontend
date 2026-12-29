import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { Archive, Building2, MapPin, Pencil, Plus } from "lucide-react";
import { branchesApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface BranchDraft {
  name: string;
  city: string;
  address: string;
  manager_name: string;
}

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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<BranchDraft>({
    name: "",
    city: "",
    address: "",
    manager_name: "",
  });
  const [busyId, setBusyId] = useState<string | null>(null);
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

  function startEdit(branch: Branch) {
    setError("");
    setEditingId(branch.id);
    setEditDraft({
      name: branch.name,
      city: branch.city,
      address: branch.address,
      manager_name: branch.manager_name,
    });
  }

  async function onSaveEdit(e: React.FormEvent, branchId: string) {
    e.preventDefault();
    if (!token) return;
    setBusyId(branchId);
    setError("");
    try {
      await branchesApi.update(token, branchId, {
        name: editDraft.name,
        city: editDraft.city,
        address: editDraft.address,
        manager_name: editDraft.manager_name,
      });
      setEditingId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update branch");
    } finally {
      setBusyId(null);
    }
  }

  async function onArchive(branchId: string) {
    if (!token) return;
    setBusyId(branchId);
    setError("");
    try {
      await branchesApi.archive(token, branchId);
      if (editingId === branchId) setEditingId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to archive branch");
    } finally {
      setBusyId(null);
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
          {branches.map((b) => {
            const isEditing = canManage && editingId === b.id;
            const isBusy = busyId === b.id;

            return (
              <div
                key={b.id}
                className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-teal-800">{b.code}</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        data-testid={`branch-status-${b.id}`}
                        className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                          b.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-stone-100 text-stone-500"
                        }`}
                      >
                        {b.is_active ? t.statusActive : t.statusArchived}
                      </span>
                      {b.is_headquarters && (
                        <span className="rounded bg-stone-900 px-2 py-0.5 font-mono text-[10px] text-white">
                          HQ
                        </span>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <form onSubmit={(e) => onSaveEdit(e, b.id)} className="mt-3 space-y-2">
                      <input
                        aria-label={`Edit name for ${b.code}`}
                        value={editDraft.name}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, name: e.target.value }))
                        }
                        required
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                      />
                      <input
                        aria-label={`Edit city for ${b.code}`}
                        value={editDraft.city}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, city: e.target.value }))
                        }
                        required
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                      />
                      <input
                        aria-label={`Edit address for ${b.code}`}
                        value={editDraft.address}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, address: e.target.value }))
                        }
                        required
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                      />
                      <input
                        aria-label={`Edit manager for ${b.code}`}
                        value={editDraft.manager_name}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, manager_name: e.target.value }))
                        }
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                      />
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          data-testid={`save-branch-${b.id}`}
                          disabled={isBusy}
                          className="rounded-lg bg-stone-900 px-3 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                        >
                          {t.actionSave}
                        </button>
                        <button
                          type="button"
                          data-testid={`cancel-branch-${b.id}`}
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
                      <h3 className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                        <Building2 className="h-4 w-4 text-stone-400" />
                        {b.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-xs text-stone-600">
                        <MapPin className="h-3.5 w-3.5 text-stone-400" />
                        {b.city} — {b.address}
                      </p>
                      <p className="mt-2 text-xs text-stone-500">
                        Manager: {b.manager_name || "—"}
                      </p>
                    </>
                  )}
                </div>

                {canManage && !isEditing && (
                  <div className="mt-3 flex items-center gap-2 border-t border-stone-100 pt-3">
                    <button
                      type="button"
                      data-testid={`edit-branch-${b.id}`}
                      disabled={isBusy}
                      onClick={() => startEdit(b)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                    >
                      <Pencil className="h-3 w-3" /> {t.actionEdit}
                    </button>
                    {!b.is_headquarters && b.is_active && (
                      <button
                        type="button"
                        data-testid={`archive-branch-${b.id}`}
                        disabled={isBusy}
                        onClick={() => onArchive(b.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <Archive className="h-3 w-3" /> {t.actionArchive}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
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
