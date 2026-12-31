import React, { useState } from "react";
import {
  Badge,
  Button,
  Grid,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Plus } from "lucide-react";
import { APP_ROUTES, INDUSTRY_OPTIONS, SUBDOMAINS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { DirectoryCompany, PlatformOverview } from "~/core/schemas";
import { companyPortalUrl, formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StatusBadge } from "~/core/ui/StatusBadge";

interface PlatformCompaniesPanelProps {
  overview: PlatformOverview;
  busy: boolean;
  slug: string;
  name: string;
  ownerEmail: string;
  industry: string;
  planCode: string;
  onSlugChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onOwnerEmailChange: (value: string) => void;
  onIndustryChange: (value: string) => void;
  onPlanCodeChange: (value: string) => void;
  onToggleCompanyStatus: (company: DirectoryCompany) => Promise<void>;
  onOnboardCompany: (e: React.FormEvent) => void;
}

export function PlatformCompaniesPanel({
  overview,
  busy,
  slug,
  name,
  ownerEmail,
  industry,
  planCode,
  onSlugChange,
  onNameChange,
  onOwnerEmailChange,
  onIndustryChange,
  onPlanCodeChange,
  onToggleCompanyStatus,
  onOnboardCompany,
}: PlatformCompaniesPanelProps) {
  const { t } = useLocale();
  const [suspendTarget, setSuspendTarget] = useState<DirectoryCompany | null>(null);

  async function confirmSuspend() {
    if (!suspendTarget) return;
    const target = suspendTarget;
    await onToggleCompanyStatus(target);
    setSuspendTarget(null);
  }

  return (
    <Grid gutter="lg">
      <Grid.Col span={{ base: 12, lg: 7 }}>
        <Paper withBorder radius="md" p="lg" component="section" h="100%">
          <Title order={2} size="h5" mb="md">
            {t.hubDirectoryTitle}
          </Title>

          <Table.ScrollContainer minWidth={760}>
            <Table highlightOnHover verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t.invoiceColCompany}</Table.Th>
                  <Table.Th>{t.planLabel}</Table.Th>
                  <Table.Th>{t.colStatus}</Table.Th>
                  <Table.Th>{t.colVersion}</Table.Th>
                  <Table.Th>{t.colActions}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {overview.companies.map((c) => (
                  <Table.Tr key={c.id} data-testid={`platform-company-row-${c.id}`}>
                    <Table.Td>
                      <Text size="xs" fw={600}>
                        {c.name}
                      </Text>
                      <Text size="11px" ff="monospace" c="dimmed">
                        {c.slug}
                        {SUBDOMAINS.LOCALHOST_SUFFIX} · {c.schema_name} · {t.maxBranchesLabel}:{" "}
                        {c.max_branches}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <StatusBadge value={c.plan_code} kind="plan" size="xs" />
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <StatusBadge value={c.status} size="xs" />
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        variant="light"
                        color="gray"
                        size="xs"
                        ff="monospace"
                        data-testid={`company-version-${c.id}`}
                      >
                        v{c.version_lock}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        <Button
                          type="button"
                          size="compact-xs"
                          variant="light"
                          color={c.status === "active" ? "red" : "teal"}
                          data-testid={`toggle-company-status-${c.id}`}
                          disabled={busy}
                          onClick={() => {
                            if (c.status === "active") {
                              setSuspendTarget(c);
                            } else {
                              void onToggleCompanyStatus(c);
                            }
                          }}
                        >
                          {c.status === "active" ? t.companySuspendBtn : t.companyReactivateBtn}
                        </Button>
                        <Button
                          component="a"
                          href={companyPortalUrl(c.slug, APP_ROUTES.HOME)}
                          variant="default"
                          size="compact-xs"
                        >
                          {t.platformPortalLink}
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      </Grid.Col>

      <Grid.Col span={{ base: 12, lg: 5 }}>
        <Paper withBorder radius="md" p="lg" component="section" h="100%">
          <Stack gap="sm">
            <div>
              <Title order={2} size="h5">
                {t.platformOnboardTitle}
              </Title>
              <Text size="xs" c="dimmed" mt={4}>
                {t.platformOnboardDesc}
              </Text>
            </div>

            <form onSubmit={onOnboardCompany}>
              <Stack gap="sm">
                <TextInput
                  name="slug"
                  size="xs"
                  label={t.fieldSubdomainSlug}
                  value={slug}
                  onChange={(e) => onSlugChange(e.currentTarget.value.toLowerCase())}
                  placeholder="acme-corp"
                  required
                  styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
                />

                <TextInput
                  name="name"
                  size="xs"
                  label={t.companyNameLabel}
                  value={name}
                  onChange={(e) => onNameChange(e.currentTarget.value)}
                  placeholder="Acme Retail Group"
                  required
                />

                <TextInput
                  name="owner_email"
                  size="xs"
                  type="email"
                  label={t.ownerEmailLabel}
                  value={ownerEmail}
                  onChange={(e) => onOwnerEmailChange(e.currentTarget.value)}
                  placeholder="owner@acme.dev"
                  required
                />

                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                  <NativeSelect
                    size="xs"
                    label={t.industryLabel}
                    value={industry}
                    onChange={(e) => onIndustryChange(e.currentTarget.value)}
                    data={INDUSTRY_OPTIONS.map((opt) => ({
                      value: opt.value,
                      label: t[opt.labelKey],
                    }))}
                  />

                  <NativeSelect
                    size="xs"
                    label={t.planLabel}
                    value={planCode}
                    onChange={(e) => onPlanCodeChange(e.currentTarget.value)}
                    data={overview.plans.map((p) => ({
                      value: p.code,
                      label: `${p.name} (${formatMoney(p.monthly_price_cents)}${t.perMonthSuffix}${
                        p.module_discount_pct > 0 ? ` · -${p.module_discount_pct}%` : ""
                      })`,
                    }))}
                  />
                </SimpleGrid>

                <Button
                  type="submit"
                  fullWidth
                  size="xs"
                  loading={busy}
                  disabled={busy}
                  leftSection={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {busy ? t.platformOnboarding : t.platformOnboardBtn}
                </Button>
              </Stack>
            </form>
          </Stack>
        </Paper>
      </Grid.Col>

      <ConfirmDangerModal
        open={suspendTarget !== null}
        variant="danger"
        title={t.dangerSuspendTitle}
        description={
          suspendTarget
            ? `${suspendTarget.name} (${suspendTarget.slug}) — ${t.dangerSuspendDesc}`
            : ""
        }
        confirmLabel={t.companySuspendBtn}
        loading={busy}
        onConfirm={confirmSuspend}
        onCancel={() => setSuspendTarget(null)}
      />
    </Grid>
  );
}
