import {
  Badge,
  Button,
  Checkbox,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { PanelLeft, Plus } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  CustomPage,
  DashboardPanel,
  HomepageBlock,
  MenuLink,
  SidebarItem,
} from "~/core/schemas";
import { NavTargetPicker } from "./NavTargetPicker";

export interface LayoutMenusPanelProps {
  menu: MenuLink[];
  blocks: HomepageBlock[];
  sidebar: SidebarItem[];
  showStorefrontSidebar: boolean;
  storefrontSidebar: SidebarItem[];
  panels: DashboardPanel[];
  customPages: CustomPage[];
  onMenuChange: (next: MenuLink[]) => void;
  onBlocksChange: (next: HomepageBlock[]) => void;
  onSidebarChange: (next: SidebarItem[]) => void;
  onShowStorefrontSidebarChange: (next: boolean) => void;
  onStorefrontSidebarChange: (next: SidebarItem[]) => void;
  onPanelsChange: (next: DashboardPanel[]) => void;
  onCreatePageFromPath: (
    rawPath: string,
    suggestedLabel: string,
    suggestedLabelVi: string | undefined,
    applyPath: (newPath: string) => void
  ) => void;
}

const FLEX_STYLE = { flex: 1, minWidth: 0 };

function patchAt<T>(items: T[], idx: number, patch: Partial<T>): T[] {
  return items.map((item, i) => (i === idx ? { ...item, ...patch } : item));
}

export function LayoutMenusPanel({
  menu,
  blocks,
  sidebar,
  showStorefrontSidebar,
  storefrontSidebar,
  panels,
  customPages,
  onMenuChange,
  onBlocksChange,
  onSidebarChange,
  onShowStorefrontSidebarChange,
  onStorefrontSidebarChange,
  onPanelsChange,
  onCreatePageFromPath,
}: LayoutMenusPanelProps) {
  const { t } = useLocale();

  function addStorefrontSidebarItem() {
    const id = `nav-${storefrontSidebar.length + 1}-${Date.now().toString(36)}`;
    onStorefrontSidebarChange([
      ...storefrontSidebar,
      {
        id,
        label: "Catalog",
        label_vi: "Danh mục",
        path: APP_ROUTES.PUBLIC_CATALOG,
        enabled: true,
      },
    ]);
  }

  function addMenuItem() {
    onMenuChange([
      ...menu,
      { label: "Catalog", label_vi: "Danh mục", href: APP_ROUTES.PUBLIC_CATALOG },
    ]);
  }

  return (
    <Stack gap="lg" id="builder-navigation">
      <Paper withBorder radius="md" p="lg" component="section">
        <Stack gap="sm">
          <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
            <Group gap="xs" align="flex-start" wrap="nowrap">
              <PanelLeft className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
              <div>
                <Title order={2} size="sm">
                  {t.storefrontSidebarTitle}
                </Title>
                <Text size="xs" c="dimmed">
                  {t.storefrontSidebarHint}
                </Text>
              </div>
            </Group>
            <Group gap="md" wrap="wrap">
              <Checkbox
                size="xs"
                label={t.showStorefrontSidebarLabel}
                checked={showStorefrontSidebar}
                onChange={(e) => onShowStorefrontSidebarChange(e.currentTarget.checked)}
              />
              <Button
                type="button"
                variant="default"
                size="xs"
                leftSection={<Plus className="h-3 w-3" aria-hidden="true" />}
                onClick={addStorefrontSidebarItem}
              >
                {t.addSidebarItemBtn}
              </Button>
            </Group>
          </Group>

          {storefrontSidebar.length > 0 && (
            <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="sm">
              {storefrontSidebar.map((item, idx) => (
                <NavTargetPicker
                  key={item.id}
                  kind="sidebar"
                  index={idx}
                  label={item.label}
                  labelVi={item.label_vi}
                  path={item.path}
                  enabled={item.enabled}
                  customPages={customPages}
                  onEnabledChange={(enabled) =>
                    onStorefrontSidebarChange(patchAt(storefrontSidebar, idx, { enabled }))
                  }
                  onLabelChange={(label) =>
                    onStorefrontSidebarChange(patchAt(storefrontSidebar, idx, { label }))
                  }
                  onLabelViChange={(label_vi) =>
                    onStorefrontSidebarChange(patchAt(storefrontSidebar, idx, { label_vi }))
                  }
                  onPathChange={(path) =>
                    onStorefrontSidebarChange(patchAt(storefrontSidebar, idx, { path }))
                  }
                  onRemove={() =>
                    onStorefrontSidebarChange(storefrontSidebar.filter((_, i) => i !== idx))
                  }
                  onCreatePageFromPath={(rawPath, suggestedLabel, suggestedLabelVi) =>
                    onCreatePageFromPath(rawPath, suggestedLabel, suggestedLabelVi, (nextPath) =>
                      onStorefrontSidebarChange(patchAt(storefrontSidebar, idx, { path: nextPath }))
                    )
                  }
                />
              ))}
            </SimpleGrid>
          )}
        </Stack>
      </Paper>

      <Paper withBorder radius="md" p="lg" component="section">
        <Stack gap="sm">
          <Group justify="space-between" align="center" gap="sm">
            <Title order={2} size="sm">
              {t.builderCustomStorefrontMenu}
            </Title>
            <Button
              type="button"
              variant="default"
              size="xs"
              leftSection={<Plus className="h-3 w-3" aria-hidden="true" />}
              onClick={addMenuItem}
            >
              {t.builderAddBtn}
            </Button>
          </Group>
          <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="sm">
            {menu.map((m, idx) => (
              <NavTargetPicker
                key={idx}
                kind="menu"
                index={idx}
                label={m.label}
                labelVi={m.label_vi}
                path={m.href}
                customPages={customPages}
                onLabelChange={(label) => onMenuChange(patchAt(menu, idx, { label }))}
                onLabelViChange={(label_vi) => onMenuChange(patchAt(menu, idx, { label_vi }))}
                onPathChange={(href) => onMenuChange(patchAt(menu, idx, { href }))}
                onRemove={() => onMenuChange(menu.filter((_, i) => i !== idx))}
                onCreatePageFromPath={(rawPath, suggestedLabel, suggestedLabelVi) =>
                  onCreatePageFromPath(rawPath, suggestedLabel, suggestedLabelVi, (nextPath) =>
                    onMenuChange(patchAt(menu, idx, { href: nextPath }))
                  )
                }
              />
            ))}
          </SimpleGrid>
        </Stack>
      </Paper>

      <Paper withBorder radius="md" p="lg" component="section">
        <Stack gap="sm">
          <Title order={2} size="sm">
            {t.builderCustomHomepageSections}
          </Title>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
            {blocks.map((b, idx) => (
              <Paper key={b.id} withBorder radius="sm" p="sm">
                <Stack gap="xs">
                  <Group justify="space-between" align="center">
                    <Badge variant="light" color="gray" size="xs" ff="monospace">
                      {b.type}
                    </Badge>
                    <Checkbox
                      size="xs"
                      aria-label={`Enable ${b.type}`}
                      checked={b.enabled}
                      onChange={(e) =>
                        onBlocksChange(patchAt(blocks, idx, { enabled: e.currentTarget.checked }))
                      }
                    />
                  </Group>
                  <TextInput
                    size="xs"
                    value={b.title}
                    onChange={(e) =>
                      onBlocksChange(patchAt(blocks, idx, { title: e.currentTarget.value }))
                    }
                  />
                  <Textarea
                    size="xs"
                    rows={2}
                    value={b.subtitle}
                    onChange={(e) =>
                      onBlocksChange(patchAt(blocks, idx, { subtitle: e.currentTarget.value }))
                    }
                  />
                </Stack>
              </Paper>
            ))}
          </SimpleGrid>
        </Stack>
      </Paper>

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
        <Paper withBorder radius="md" p="lg" component="section">
          <Stack gap="xs">
            <Title order={2} size="sm" mb={4}>
              {t.builderCustomAdminSidebar}
            </Title>
            {sidebar.map((s, idx) => (
              <Group key={s.id} gap="xs" wrap="nowrap">
                <Checkbox
                  size="xs"
                  aria-label={`Enable ${s.label || s.id}`}
                  checked={s.enabled}
                  disabled={s.id === "builder"}
                  onChange={(e) =>
                    onSidebarChange(patchAt(sidebar, idx, { enabled: e.currentTarget.checked }))
                  }
                />
                <TextInput
                  size="xs"
                  value={s.label}
                  onChange={(e) =>
                    onSidebarChange(patchAt(sidebar, idx, { label: e.currentTarget.value }))
                  }
                  style={FLEX_STYLE}
                />
              </Group>
            ))}
          </Stack>
        </Paper>

        <Paper withBorder radius="md" p="lg" component="section">
          <Stack gap="xs">
            <Title order={2} size="sm" mb={4}>
              {t.builderCustomDashboardPanels}
            </Title>
            {panels.map((p, idx) => (
              <Group key={p.id} gap="xs" wrap="nowrap">
                <Checkbox
                  size="xs"
                  aria-label={`Enable ${p.title || p.id}`}
                  checked={p.enabled}
                  onChange={(e) =>
                    onPanelsChange(patchAt(panels, idx, { enabled: e.currentTarget.checked }))
                  }
                />
                <TextInput
                  size="xs"
                  value={p.title}
                  onChange={(e) =>
                    onPanelsChange(patchAt(panels, idx, { title: e.currentTarget.value }))
                  }
                  style={FLEX_STYLE}
                />
              </Group>
            ))}
          </Stack>
        </Paper>
      </SimpleGrid>
    </Stack>
  );
}
