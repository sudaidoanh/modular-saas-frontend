import {
  ActionIcon,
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
import { PanelLeft, Plus, Trash2 } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { DashboardPanel, HomepageBlock, MenuLink, SidebarItem } from "~/core/schemas";

export interface LayoutMenusPanelProps {
  menu: MenuLink[];
  blocks: HomepageBlock[];
  sidebar: SidebarItem[];
  showStorefrontSidebar: boolean;
  storefrontSidebar: SidebarItem[];
  panels: DashboardPanel[];
  onMenuChange: (next: MenuLink[]) => void;
  onBlocksChange: (next: HomepageBlock[]) => void;
  onSidebarChange: (next: SidebarItem[]) => void;
  onShowStorefrontSidebarChange: (next: boolean) => void;
  onStorefrontSidebarChange: (next: SidebarItem[]) => void;
  onPanelsChange: (next: DashboardPanel[]) => void;
}

const MONO_STYLE = {
  input: {
    fontFamily: "var(--mantine-font-family-monospace)",
    fontSize: "var(--mantine-font-size-xs)",
  },
};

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
  onMenuChange,
  onBlocksChange,
  onSidebarChange,
  onShowStorefrontSidebarChange,
  onStorefrontSidebarChange,
  onPanelsChange,
}: LayoutMenusPanelProps) {
  const { t } = useLocale();

  function addStorefrontSidebarItem() {
    const id = `nav-${storefrontSidebar.length + 1}-${Date.now().toString(36)}`;
    onStorefrontSidebarChange([
      ...storefrontSidebar,
      { id, label: "Catalog", path: APP_ROUTES.PUBLIC_CATALOG, enabled: true },
    ]);
  }

  return (
    <Stack gap="lg">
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
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xs">
              {storefrontSidebar.map((item, idx) => (
                <Group key={item.id} gap="xs" wrap="nowrap">
                  <Checkbox
                    size="xs"
                    aria-label={`Enable ${item.label || item.id}`}
                    checked={item.enabled}
                    onChange={(e) =>
                      onStorefrontSidebarChange(
                        patchAt(storefrontSidebar, idx, { enabled: e.currentTarget.checked })
                      )
                    }
                  />
                  <TextInput
                    size="xs"
                    aria-label={`Sidebar label ${idx + 1}`}
                    value={item.label}
                    onChange={(e) =>
                      onStorefrontSidebarChange(
                        patchAt(storefrontSidebar, idx, { label: e.currentTarget.value })
                      )
                    }
                    style={FLEX_STYLE}
                  />
                  <TextInput
                    size="xs"
                    aria-label={`Sidebar path ${idx + 1}`}
                    value={item.path}
                    onChange={(e) =>
                      onStorefrontSidebarChange(
                        patchAt(storefrontSidebar, idx, { path: e.currentTarget.value })
                      )
                    }
                    style={FLEX_STYLE}
                    styles={MONO_STYLE}
                  />
                  <ActionIcon
                    type="button"
                    variant="subtle"
                    color="red"
                    size="sm"
                    aria-label={`Remove ${item.label || item.id}`}
                    onClick={() =>
                      onStorefrontSidebarChange(storefrontSidebar.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </ActionIcon>
                </Group>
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
              onClick={() => onMenuChange([...menu, { label: "New Link", href: "#catalog" }])}
            >
              {t.builderAddBtn}
            </Button>
          </Group>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xs">
            {menu.map((m, idx) => (
              <Group key={idx} gap="xs" wrap="nowrap">
                <TextInput
                  size="xs"
                  value={m.label}
                  onChange={(e) =>
                    onMenuChange(patchAt(menu, idx, { label: e.currentTarget.value }))
                  }
                  style={FLEX_STYLE}
                />
                <TextInput
                  size="xs"
                  value={m.href}
                  onChange={(e) =>
                    onMenuChange(patchAt(menu, idx, { href: e.currentTarget.value }))
                  }
                  style={FLEX_STYLE}
                  styles={MONO_STYLE}
                />
                <ActionIcon
                  type="button"
                  variant="subtle"
                  color="red"
                  size="sm"
                  aria-label={`Remove ${m.label || idx}`}
                  onClick={() => onMenuChange(menu.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </ActionIcon>
              </Group>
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
