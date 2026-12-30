import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import {
  Alert,
  Button,
  Divider,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { ArrowLeft, ArrowLeftRight } from "lucide-react";
import { generateIdempotencyKey, inventoryApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface ProductOption {
  product_id: string;
  sku: string;
  product_name: string;
}

export function InventoryTransferView() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();

  const defaultFromBranchId = dashboard.actor.branch_scope_id || dashboard.branches[0]?.id || "";
  const defaultToBranchId =
    dashboard.branches.find((b) => b.id !== defaultFromBranchId)?.id ||
    dashboard.branches[0]?.id ||
    "";

  const [inventory, setInventory] = useState<BranchInventory[]>([]);
  const [productId, setProductId] = useState("");
  const [fromBranchId, setFromBranchId] = useState(defaultFromBranchId);
  const [toBranchId, setToBranchId] = useState(defaultToBranchId);
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("inventory-transfer")
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const resetKey = () => setIdempotencyKey(generateIdempotencyKey("inventory-transfer"));

  const loadInventory = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      setInventory(await inventoryApi.list(token));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const productOptions = useMemo<ProductOption[]>(() => {
    const byId = new Map<string, ProductOption>();
    for (const row of inventory) {
      if (!byId.has(row.product_id)) {
        byId.set(row.product_id, {
          product_id: row.product_id,
          sku: row.sku,
          product_name: row.product_name,
        });
      }
    }
    return Array.from(byId.values()).sort((a, b) => a.sku.localeCompare(b.sku));
  }, [inventory]);

  useEffect(() => {
    if (!productId && productOptions.length > 0) {
      setProductId(productOptions[0].product_id);
    }
  }, [productId, productOptions]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");

    if (!productId) {
      setError("Please select a product to transfer.");
      return;
    }
    if (!fromBranchId || !toBranchId) {
      setError("Please select both source and destination branches.");
      return;
    }
    if (fromBranchId === toBranchId) {
      setError("Source and destination branches must be different.");
      return;
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      setError("Transfer quantity must be an integer of at least 1.");
      return;
    }

    setSubmitting(true);
    try {
      await inventoryApi.transfer(
        token,
        {
          product_id: productId,
          from_branch_id: fromBranchId,
          to_branch_id: toBranchId,
          quantity: qty,
          notes: notes.trim(),
        },
        idempotencyKey
      );
      resetKey();
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_INVENTORY);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Stock transfer failed");
    } finally {
      setSubmitting(false);
    }
  }

  const productSelectData = [
    { value: "", label: `${t.fieldSelectProduct}...` },
    ...productOptions.map((p) => ({
      value: p.product_id,
      label: `${p.sku} — ${p.product_name}`,
    })),
  ];

  const branchSelectData = dashboard.branches.map((b) => ({
    value: b.id,
    label: `${b.name} (${b.code})`,
  }));

  return (
    <Stack gap="lg" maw={672} mx="auto">
      <Stack gap={6}>
        <Button
          component={Link}
          to={APP_ROUTES.ADMIN_INVENTORY}
          variant="subtle"
          color="gray"
          size="compact-xs"
          px={0}
          w="fit-content"
          leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t.backToList}
        </Button>
        <Group gap="xs" wrap="nowrap">
          <ArrowLeftRight
            className="h-6 w-6 shrink-0"
            style={{ color: "var(--mantine-color-teal-6)" }}
            aria-hidden="true"
          />
          <Title order={1} size="h3">
            {t.inventoryTransferTitle}
          </Title>
        </Group>
      </Stack>

      {error && (
        <Alert data-testid="transfer-error" color="red" variant="light">
          {error}
        </Alert>
      )}

      {loading ? (
        <Paper withBorder p="xl" radius="md" ta="center">
          <Text size="xs" c="dimmed">
            {t.loadingRecord}
          </Text>
        </Paper>
      ) : (
        <Paper component="form" onSubmit={handleSubmit} withBorder p="lg" radius="md">
          <Stack gap="md">
            <NativeSelect
              id="transfer-product"
              label={t.colProduct}
              value={productId}
              onChange={(e) => {
                setProductId(e.currentTarget.value);
                resetKey();
              }}
              required
              withAsterisk={false}
              size="xs"
              data={productSelectData}
            />

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <NativeSelect
                id="transfer-from-branch"
                label={t.inventoryFromBranch}
                value={fromBranchId}
                onChange={(e) => {
                  setFromBranchId(e.currentTarget.value);
                  resetKey();
                }}
                required
                withAsterisk={false}
                size="xs"
                data={branchSelectData}
              />

              <NativeSelect
                id="transfer-to-branch"
                label={t.inventoryToBranch}
                value={toBranchId}
                onChange={(e) => {
                  setToBranchId(e.currentTarget.value);
                  resetKey();
                }}
                required
                withAsterisk={false}
                size="xs"
                data={branchSelectData}
              />
            </SimpleGrid>

            <TextInput
              id="transfer-quantity"
              type="number"
              min={1}
              step={1}
              label={t.inventoryQuantity}
              value={quantity}
              onChange={(e) => {
                setQuantity(e.currentTarget.value);
                resetKey();
              }}
              required
              withAsterisk={false}
              size="xs"
              styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
            />

            <TextInput
              id="transfer-notes"
              label={t.inventoryNotesLabel}
              value={notes}
              onChange={(e) => {
                setNotes(e.currentTarget.value);
                resetKey();
              }}
              size="xs"
            />

            <Divider />

            <Group justify="flex-end" gap="xs" wrap="wrap">
              <Button component={Link} to={APP_ROUTES.ADMIN_INVENTORY} variant="default" size="xs">
                {t.actionCancel}
              </Button>
              <Button
                type="submit"
                size="xs"
                loading={submitting}
                disabled={submitting}
                data-testid="submit-transfer"
                leftSection={<ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {submitting ? t.saving : t.inventoryTransferBtn}
              </Button>
            </Group>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
