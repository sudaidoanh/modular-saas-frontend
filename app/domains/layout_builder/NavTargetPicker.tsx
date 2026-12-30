import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  TextInput,
} from "@mantine/core";
import { AlertTriangle, FilePlus2, Trash2 } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CustomPage } from "~/core/schemas";
import { inspectNavTarget } from "./validators";

const CUSTOM_URL_SENTINEL = "__custom_url__";

const MONO_STYLE = {
  input: {
    fontFamily: "var(--mantine-font-family-monospace)",
    fontSize: "var(--mantine-font-size-xs)",
  },
};

export interface NavTargetPickerProps {
  kind: "sidebar" | "menu";
  index: number;
  label: string;
  labelVi?: string;
  path: string;
  enabled?: boolean;
  customPages: CustomPage[];
  onEnabledChange?: (enabled: boolean) => void;
  onLabelChange: (label: string) => void;
  onLabelViChange: (labelVi: string) => void;
  onPathChange: (path: string) => void;
  onRemove: () => void;
  onCreatePageFromPath?: (
    rawPath: string,
    suggestedLabel: string,
    suggestedLabelVi?: string
  ) => void;
}

export function NavTargetPicker({
  kind,
  index,
  label,
  labelVi,
  path,
  enabled,
  customPages,
  onEnabledChange,
  onLabelChange,
  onLabelViChange,
  onPathChange,
  onRemove,
  onCreatePageFromPath,
}: NavTargetPickerProps) {
  const { t } = useLocale();
  const isSidebar = kind === "sidebar";
  const prefix = isSidebar ? "Sidebar" : "Menu";

  const builtinOptions = [
    { value: APP_ROUTES.HOME, label: `${t.storefrontNavOverview} (${APP_ROUTES.HOME})` },
    {
      value: APP_ROUTES.PUBLIC_CATALOG,
      label: `${t.storefrontNavAllProducts} (${APP_ROUTES.PUBLIC_CATALOG})`,
    },
    {
      value: APP_ROUTES.PUBLIC_LOOKUP,
      label: `${t.storefrontNavLookup} (${APP_ROUTES.PUBLIC_LOOKUP})`,
    },
    {
      value: APP_ROUTES.PUBLIC_BLOG,
      label: `${t.storefrontNavBlog} (${APP_ROUTES.PUBLIC_BLOG})`,
    },
    {
      value: APP_ROUTES.MY_PORTAL,
      label: `${t.myPortalLink} (${APP_ROUTES.MY_PORTAL})`,
    },
  ];

  const customPageOptions = customPages.map((p) => ({
    value: `${APP_ROUTES.PAGES_BASE}/${p.slug}`,
    label: `${p.title}${p.published ? "" : ` (${t.statusDraft})`} (${APP_ROUTES.PAGES_BASE}/${p.slug})`,
  }));

  const trimmedPath = path.trim();
  const allOptionValues = new Set([
    ...builtinOptions.map((o) => o.value),
    ...customPageOptions.map((o) => o.value),
  ]);
  const selectedTarget = allOptionValues.has(trimmedPath) ? trimmedPath : CUSTOM_URL_SENTINEL;
  const targetStatus = inspectNavTarget(trimmedPath, customPages);
  const shows404Warning = trimmedPath.startsWith("/") && targetStatus === "not_found";

  const selectData = [
    { group: t.navGroupBuiltin, items: builtinOptions },
    ...(customPageOptions.length > 0
      ? [{ group: t.navGroupCustomPages, items: customPageOptions }]
      : []),
    {
      group: t.navGroupExternal,
      items: [{ value: CUSTOM_URL_SENTINEL, label: t.navOptionCustomUrl }],
    },
  ];

  return (
    <Paper withBorder radius="sm" p="xs">
      <Stack gap="xs">
        <Group gap="xs" align="flex-end" wrap="nowrap">
          {isSidebar && onEnabledChange && (
            <Checkbox
              size="xs"
              mb={6}
              aria-label={`Enable ${label || `${prefix} ${index + 1}`}`}
              checked={Boolean(enabled)}
              onChange={(e) => onEnabledChange(e.currentTarget.checked)}
            />
          )}
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs" style={{ flex: 1, minWidth: 0 }}>
            <TextInput
              size="xs"
              label={t.navLabelEn}
              aria-label={`${prefix} label ${index + 1}`}
              value={label}
              onChange={(e) => onLabelChange(e.currentTarget.value)}
            />
            <TextInput
              size="xs"
              label={t.navLabelVi}
              aria-label={`${prefix} label VI ${index + 1}`}
              value={labelVi ?? ""}
              onChange={(e) => onLabelViChange(e.currentTarget.value)}
            />
          </SimpleGrid>
          <ActionIcon
            type="button"
            variant="subtle"
            color="red"
            size="sm"
            mb={3}
            aria-label={`Remove ${label || index}`}
            onClick={onRemove}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </ActionIcon>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
          <NativeSelect
            size="xs"
            label={t.navTargetLabel}
            aria-label={`${prefix} target ${index + 1}`}
            value={selectedTarget}
            data={selectData}
            onChange={(e) => {
              const next = e.currentTarget.value;
              if (next !== CUSTOM_URL_SENTINEL) {
                onPathChange(next);
              }
            }}
          />
          <TextInput
            size="xs"
            label={t.navPathLabel}
            aria-label={`${prefix} path ${index + 1}`}
            value={path}
            onChange={(e) => onPathChange(e.currentTarget.value)}
            styles={MONO_STYLE}
          />
        </SimpleGrid>

        {shows404Warning && (
          <Group justify="space-between" gap="xs" wrap="wrap" data-testid="nav-404-warning">
            <Badge
              color="yellow"
              variant="light"
              size="xs"
              leftSection={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
            >
              {t.navWillReturn404}
            </Badge>
            {onCreatePageFromPath && (
              <Button
                type="button"
                size="compact-xs"
                variant="light"
                color="teal"
                leftSection={<FilePlus2 className="h-3 w-3" aria-hidden="true" />}
                onClick={() => onCreatePageFromPath(trimmedPath, label, labelVi)}
              >
                {t.navCreatePageBtn}
              </Button>
            )}
          </Group>
        )}

        {targetStatus === "draft_page" && (
          <Group gap="xs" data-testid="nav-draft-warning">
            <Badge
              color="yellow"
              variant="light"
              size="xs"
              leftSection={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
            >
              {t.navDraftPageWarning}
            </Badge>
          </Group>
        )}

        {targetStatus === "unsafe_url" && (
          <Group gap="xs" data-testid="nav-unsafe-warning">
            <Badge
              color="red"
              variant="light"
              size="xs"
              leftSection={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
            >
              {t.navUnsafeUrlWarning}
            </Badge>
          </Group>
        )}
      </Stack>
    </Paper>
  );
}
