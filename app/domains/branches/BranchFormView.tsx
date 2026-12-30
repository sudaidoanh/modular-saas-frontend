import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { branchesApi, generateIdempotencyKey, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationsMap } from "~/core/schemas";
import { LocalizedFieldsInput } from "~/core/ui/LocalizedFieldsInput";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface BranchFormViewProps {
  mode: "create" | "edit";
}

export function BranchFormView({ mode }: BranchFormViewProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [managerName, setManagerName] = useState("");
  const [description, setDescription] = useState("");
  const [translations, setTranslations] = useState<TranslationsMap>({});
  const [versionLock, setVersionLock] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("branch-create")
  );
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  const resetCreateKey = () => {
    if (mode === "create") {
      setIdempotencyKey(generateIdempotencyKey("branch-create"));
    }
  };

  const loadRecord = useCallback(async () => {
    if (!token || mode !== "edit" || !id) return;
    setLoading(true);
    setError("");
    setStaleConflict(false);
    try {
      const branch = await branchesApi.getById(token, id);
      setCode(branch.code);
      setName(branch.name);
      setCity(branch.city);
      setAddress(branch.address);
      setManagerName(branch.manager_name || "");
      setDescription(branch.description || "");
      setTranslations(branch.translations ?? {});
      setVersionLock(branch.version_lock);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load branch");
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
    setSaving(true);
    setError("");
    setStaleConflict(false);

    try {
      if (mode === "create") {
        await branchesApi.create(
          token,
          {
            code: code.trim().toUpperCase(),
            name: name.trim(),
            city: city.trim(),
            address: address.trim(),
            manager_name: managerName.trim(),
            description: description.trim(),
            translations,
          },
          idempotencyKey
        );
        setIdempotencyKey(generateIdempotencyKey("branch-create"));
      } else if (id) {
        await branchesApi.update(token, id, {
          name: name.trim(),
          city: city.trim(),
          address: address.trim(),
          manager_name: managerName.trim(),
          description: description.trim(),
          translations,
          version_lock: versionLock,
        });
      }
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_BRANCHES);
    } catch (err: unknown) {
      if (mode === "edit" && isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to save branch");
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
            to={APP_ROUTES.ADMIN_BRANCHES}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-stone-900">
            {mode === "create" ? t.createBranchTitle : t.editBranchTitle}
          </h1>
        </div>
        {mode === "edit" && (
          <div className="flex items-center gap-2">
            {code && (
              <span className="rounded-lg bg-stone-100 px-2.5 py-1 font-mono text-xs font-semibold text-stone-700">
                {code}
              </span>
            )}
            <span
              data-testid="branch-form-version"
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
          {mode === "create" && (
            <div>
              <label
                htmlFor="branch-code"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Branch Code
              </label>
              <input
                id="branch-code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  resetCreateKey();
                }}
                placeholder="DN-03"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          )}

          <div>
            <label htmlFor="branch-name" className="mb-1 block text-xs font-medium text-stone-700">
              Branch Name
            </label>
            <input
              id="branch-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                resetCreateKey();
              }}
              placeholder="Da Nang Flagship"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="branch-city"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.cityLabel}
              </label>
              <input
                id="branch-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  resetCreateKey();
                }}
                placeholder="Da Nang"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="branch-manager"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Branch Manager Name
              </label>
              <input
                id="branch-manager"
                value={managerName}
                onChange={(e) => {
                  setManagerName(e.target.value);
                  resetCreateKey();
                }}
                placeholder="Linh Pham"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="branch-address"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              Street Address
            </label>
            <input
              id="branch-address"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                resetCreateKey();
              }}
              placeholder="88 Bach Dang"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label
              htmlFor="branch-description"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              {t.branchDescriptionLabel}
            </label>
            <textarea
              id="branch-description"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                resetCreateKey();
              }}
              placeholder="Branch overview and storefront notes"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>

          <LocalizedFieldsInput
            value={translations}
            onChange={(next) => {
              setTranslations(next);
              resetCreateKey();
            }}
            fields={[
              { key: "name", label: "Branch Name", placeholder: name },
              {
                key: "description",
                label: t.branchDescriptionLabel,
                multiline: true,
                placeholder: description,
              },
              { key: "address", label: "Street Address", placeholder: address },
            ]}
          />

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4">
            <Link
              to={APP_ROUTES.ADMIN_BRANCHES}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.actionCancel}
            </Link>
            <button
              type="submit"
              disabled={saving}
              data-testid="submit-branch-form"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? t.saving : mode === "create" ? t.addBranch : t.actionSave}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
