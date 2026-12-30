import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from "react-router";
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
import { ArrowLeft } from "lucide-react";
import { commerceApi, generateIdempotencyKey, inventoryApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory, Product } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function InventoryAdjustView() {
  const { productId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();

  const initialBranch =
    searchParams.get("branch_id") ||
    dashboard.actor.branch_scope_id ||
    dashboard.branches[0]?.id ||
    "";

  const [branchId, setBranchId] = useState(initialBranch);
  const [rows, setRows] = useState<BranchInventory[]>([]);
  const [product, setProduct] = useState<Product | null>(null);
  const [mode, setMode] = useState<"target" | "delta">("target");
  const [targetQty, setTargetQty] = useState("");
  const [deltaQty, setDeltaQty] = useState("0");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("inventory-adjust")
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const resetKey = () => setIdempotencyKey(generateIdempotencyKey("inventory-adjust"));

  const loadData = useCallback(async () => {
    if (!token || !productId) return;
    setLoading(true);
    setError("");
    try {
      const [invRows, prod] = await Promise.all([
        inventoryApi.list(token, { productId }),
        commerceApi.getProductById(token, productId).catch(() => null),
      ]);
      setRows(invRows);
      setProduct(prod);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [token, productId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const currentRow = useMemo(
    () => rows.find((r) => r.branch_id === branchId) ?? null,
    [rows, branchId]
  );
  const currentStock = currentRow?.stock_qty ?? 0;

  useEffect(() => {
    setTargetQty(String(currentStock));
    setDeltaQty("0");
  }, [currentStock, branchId]);

  const productSku = product?.sku || rows[0]?.sku || productId || "";
  const productName = product?.name || rows[0]?.product_name || "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !productId || !branchId) return;
    setError("");

    let nextStock: number;
    if (mode === "target") {
      if (targetQty.trim() === "") {
        setError("Stock quantity must be a non-negative integer.");
        return;
      }
      nextStock = Number(targetQty);
    } else {
      if (deltaQty.trim() === "") {
        setError("Delta quantity must be a valid integer.");
        return;
      }
      const delta = Number(deltaQty);
      if (!Number.isInteger(delta)) {
        setError("Delta quantity must be a valid integer.");
        return;
      }
      nextStock = currentStock + delta;
    }

    if (!Number.isInteger(nextStock) || nextStock < 0) {
      setError("Stock quantity must be a non-negative integer.");
      return;
    }

    setSaving(true);
    try {
      await inventoryApi.upsertStock(
        token,
        {
          branch_id: branchId,
          product_id: productId,
          stock_qty: nextStock,
        },
        idempotencyKey
      );
      resetKey();
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_INVENTORY);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to adjust stock");
    } finally {
      setSaving(false);
    }
  }

  const branchOptions = dashboard.branches.map((b) => ({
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
        <Title order={1} size="h3">
          {t.inventoryAdjustTitle}
        </Title>
        {productName && (
          <Text size="xs" c="dimmed">
            <Text component="span" ff="monospace" c="dimmed">
              {productSku}
            </Text>{" "}
            · {productName}
          </Text>
        )}
      </Stack>

      {error && (
        <Alert data-testid="adjust-error" color="red" variant="light">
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
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <NativeSelect
                id="adjust-branch"
                label={t.branchLabel}
                value={branchId}
                onChange={(e) => {
                  setBranchId(e.currentTarget.value);
                  resetKey();
                }}
                required
                withAsterisk={false}
                size="xs"
                data={branchOptions}
              />

              <Paper withBorder p="sm" radius="md">
                <Text size="11px" fw={600} tt="uppercase" c="dimmed">
                  {t.inventoryCurrentStockLabel}
                </Text>
                <Text
                  data-testid="adjust-current-stock"
                  ff="monospace"
                  size="xl"
                  fw={700}
                  c="teal"
                  mt={4}
                >
                  {currentStock}
                </Text>
              </Paper>
            </SimpleGrid>

            <Group gap="xs" wrap="wrap">
              <Button
                type="button"
                size="xs"
                variant={mode === "target" ? "filled" : "default"}
                onClick={() => {
                  setMode("target");
                  resetKey();
                }}
              >
                {t.inventoryAdjustModeTarget}
              </Button>
              <Button
                type="button"
                size="xs"
                variant={mode === "delta" ? "filled" : "default"}
                onClick={() => {
                  setMode("delta");
                  resetKey();
                }}
              >
                {t.inventoryAdjustModeDelta}
              </Button>
            </Group>

            {mode === "target" ? (
              <TextInput
                id="adjust-target-qty"
                type="number"
                min={0}
                step={1}
                label={t.inventoryTargetStockLabel}
                value={targetQty}
                onChange={(e) => {
                  setTargetQty(e.currentTarget.value);
                  resetKey();
                }}
                size="xs"
                styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
              />
            ) : (
              <TextInput
                id="adjust-delta-qty"
                type="number"
                step={1}
                label={t.inventoryDeltaLabel}
                value={deltaQty}
                onChange={(e) => {
                  setDeltaQty(e.currentTarget.value);
                  resetKey();
                }}
                size="xs"
                styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
              />
            )}

            <Divider />

            <Group justify="flex-end" gap="xs" wrap="wrap">
              <Button component={Link} to={APP_ROUTES.ADMIN_INVENTORY} variant="default" size="xs">
                {t.actionCancel}
              </Button>
              <Button
                type="submit"
                size="xs"
                loading={saving}
                disabled={saving}
                data-testid="submit-adjust-stock"
              >
                {saving ? t.saving : t.inventoryAdjustBtn}
              </Button>
            </Group>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
