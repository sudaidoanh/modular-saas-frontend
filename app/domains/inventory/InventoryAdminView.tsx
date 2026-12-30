import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Alert, Button, Group, NativeSelect, Stack, Text, Title } from "@mantine/core";
import { ArrowLeftRight, RefreshCw, Warehouse } from "lucide-react";
import { inventoryApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { CRUD_ROUTES, PAGINATION, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory, StockTransfer } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { InventoryStockPanel } from "./InventoryStockPanel";
import { InventoryTransferPanel } from "./InventoryTransferPanel";

export function InventoryAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.CATALOG_WRITE);

  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [filterQuery, setFilterQuery] = useState("");
  const [stockPage, setStockPage] = useState(1);
  const [stockPageSize, setStockPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [stockTotal, setStockTotal] = useState(0);
  const [transferPage, setTransferPage] = useState(1);
  const [transferPageSize, setTransferPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [transferTotal, setTransferTotal] = useState(0);
  const [inventory, setInventory] = useState<BranchInventory[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [error, setError] = useState("");

  const loadStock = useCallback(async () => {
    if (!token) return;
    setError("");
    const res = await inventoryApi.listStockPaginated(token, {
      branchId: selectedBranchId || undefined,
      q: filterQuery.trim() || undefined,
      page: stockPage,
      pageSize: stockPageSize,
    });
    setInventory(res.items);
    setStockTotal(res.total);
  }, [token, selectedBranchId, filterQuery, stockPage, stockPageSize]);

  const loadTransfers = useCallback(async () => {
    if (!token) return;
    setError("");
    const res = await inventoryApi.listTransfersPaginated(token, {
      branchId: selectedBranchId || undefined,
      page: transferPage,
      pageSize: transferPageSize,
    });
    setTransfers(res.items);
    setTransferTotal(res.total);
  }, [token, selectedBranchId, transferPage, transferPageSize]);

  const load = useCallback(async () => {
    await Promise.all([loadStock(), loadTransfers()]);
  }, [loadStock, loadTransfers]);

  useEffect(() => {
    loadStock().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [loadStock]);

  useEffect(() => {
    loadTransfers().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [loadTransfers]);

  const branchOptions = [
    { value: "", label: t.allBranches },
    ...dashboard.branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
  ];

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
        <Stack gap={4}>
          <Group gap="xs" wrap="nowrap">
            <Warehouse
              className="h-6 w-6 shrink-0"
              style={{ color: "var(--mantine-color-teal-6)" }}
              aria-hidden="true"
            />
            <Title order={1} size="h3">
              {t.inventoryTitle}
            </Title>
          </Group>
          <Text size="sm" c="dimmed">
            {t.inventorySubtitle}
          </Text>
        </Stack>

        <Group gap="xs" wrap="wrap">
          <NativeSelect
            size="xs"
            aria-label={t.branchLabel}
            data-testid="inventory-branch-filter"
            value={selectedBranchId}
            onChange={(e) => {
              setSelectedBranchId(e.currentTarget.value);
              setStockPage(1);
              setTransferPage(1);
            }}
            data={branchOptions}
          />
          <Button
            type="button"
            variant="default"
            size="xs"
            leftSection={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() =>
              load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"))
            }
          >
            {t.refresh}
          </Button>
          {canWrite && (
            <Button
              component={Link}
              to={CRUD_ROUTES.ADMIN_INVENTORY_TRANSFER}
              data-testid="new-stock-transfer-link"
              size="xs"
              leftSection={<ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.newTransferBtn}
            </Button>
          )}
        </Group>
      </Group>

      {error && (
        <Alert data-testid="inventory-error" color="red" variant="light">
          {error}
        </Alert>
      )}

      <InventoryStockPanel
        inventory={inventory}
        total={stockTotal}
        page={stockPage}
        pageSize={stockPageSize}
        filterQuery={filterQuery}
        canWrite={canWrite}
        onFilterChange={(value) => {
          setFilterQuery(value);
          setStockPage(1);
        }}
        onPageChange={setStockPage}
        onPageSizeChange={(nextSize) => {
          setStockPageSize(nextSize);
          setStockPage(1);
        }}
      />
      <InventoryTransferPanel
        transfers={transfers}
        total={transferTotal}
        page={transferPage}
        pageSize={transferPageSize}
        onPageChange={setTransferPage}
        onPageSizeChange={(nextSize) => {
          setTransferPageSize(nextSize);
          setTransferPage(1);
        }}
      />
    </Stack>
  );
}
