import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Center,
  Container,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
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
    <Container size="sm" px={0}>
      <Stack gap="lg">
        <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
          <Stack gap={6}>
            <div>
              <Button
                component={Link}
                to={APP_ROUTES.ADMIN_BRANCHES}
                variant="subtle"
                color="gray"
                size="compact-xs"
                leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.backToList}
              </Button>
            </div>
            <Title order={1} size="h2">
              {mode === "create" ? t.createBranchTitle : t.editBranchTitle}
            </Title>
          </Stack>

          {mode === "edit" && (
            <Group gap="xs">
              {code && (
                <Badge variant="light" color="gray" ff="monospace" size="sm">
                  {code}
                </Badge>
              )}
              <Badge
                data-testid="branch-form-version"
                variant="light"
                color="teal"
                ff="monospace"
                size="sm"
              >
                {t.versionLockLabel}: v{versionLock}
              </Badge>
            </Group>
          )}
        </Group>

        {staleConflict && <StaleVersionBanner onReload={loadRecord} reloading={loading} />}

        {error && (
          <Alert color="red" variant="light" radius="md">
            {error}
          </Alert>
        )}

        {loading ? (
          <Paper withBorder radius="md" p="xl">
            <Center>
              <Text size="xs" c="dimmed">
                {t.loadingRecord}
              </Text>
            </Center>
          </Paper>
        ) : (
          <Paper withBorder radius="md" p="lg">
            <form onSubmit={handleSubmit}>
              <Stack gap="md">
                {mode === "create" && (
                  <TextInput
                    id="branch-code"
                    name="code"
                    label={t.fieldBranchCode}
                    value={code}
                    onChange={(e) => {
                      setCode(e.currentTarget.value);
                      resetCreateKey();
                    }}
                    placeholder="DN-03"
                    required
                    withAsterisk={false}
                    styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
                  />
                )}

                <TextInput
                  id="branch-name"
                  name="name"
                  label={t.fieldBranchName}
                  value={name}
                  onChange={(e) => {
                    setName(e.currentTarget.value);
                    resetCreateKey();
                  }}
                  placeholder="Da Nang Flagship"
                  required
                  withAsterisk={false}
                />

                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <TextInput
                    id="branch-city"
                    name="city"
                    label={t.cityLabel}
                    value={city}
                    onChange={(e) => {
                      setCity(e.currentTarget.value);
                      resetCreateKey();
                    }}
                    placeholder="Da Nang"
                    required
                    withAsterisk={false}
                  />

                  <TextInput
                    id="branch-manager"
                    name="manager_name"
                    label={t.fieldBranchManager}
                    value={managerName}
                    onChange={(e) => {
                      setManagerName(e.currentTarget.value);
                      resetCreateKey();
                    }}
                    placeholder="Linh Pham"
                  />
                </SimpleGrid>

                <TextInput
                  id="branch-address"
                  name="address"
                  label={t.fieldStreetAddress}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.currentTarget.value);
                    resetCreateKey();
                  }}
                  placeholder="88 Bach Dang"
                  required
                  withAsterisk={false}
                />

                <Textarea
                  id="branch-description"
                  label={t.branchDescriptionLabel}
                  rows={3}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.currentTarget.value);
                    resetCreateKey();
                  }}
                  placeholder={t.fieldBranchOverviewPlaceholder}
                />

                <LocalizedFieldsInput
                  value={translations}
                  onChange={(next) => {
                    setTranslations(next);
                    resetCreateKey();
                  }}
                  fields={[
                    { key: "name", label: t.fieldBranchName, placeholder: name },
                    {
                      key: "description",
                      label: t.branchDescriptionLabel,
                      multiline: true,
                      placeholder: description,
                    },
                    { key: "address", label: t.fieldStreetAddress, placeholder: address },
                  ]}
                />

                <Divider />

                <Group justify="flex-end" gap="xs">
                  <Button
                    component={Link}
                    to={APP_ROUTES.ADMIN_BRANCHES}
                    variant="default"
                    size="xs"
                  >
                    {t.actionCancel}
                  </Button>
                  <Button
                    type="submit"
                    loading={saving}
                    disabled={saving}
                    data-testid="submit-branch-form"
                    size="xs"
                  >
                    {saving ? t.saving : mode === "create" ? t.addBranch : t.actionSave}
                  </Button>
                </Group>
              </Stack>
            </form>
          </Paper>
        )}
      </Stack>
    </Container>
  );
}
