import React, { useState } from "react";
import {
  Button,
  Group,
  NumberInput,
  Paper,
  PasswordInput,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Clock, ShieldOff, UserPlus } from "lucide-react";
import { PHASE4C_DEFAULTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { MaintenanceTechnician } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface MaintenanceTechniciansPanelProps {
  technicians: MaintenanceTechnician[];
  busy: boolean;
  onCreate: (payload: {
    email: string;
    full_name: string;
    password: string;
    ttl_days: number;
    notes: string;
  }) => Promise<void>;
  onExtend: (userId: string, ttlDays: number) => Promise<void>;
  onRevoke: (userId: string) => Promise<void>;
}

export function MaintenanceTechniciansPanel({
  technicians,
  busy,
  onCreate,
  onExtend,
  onRevoke,
}: MaintenanceTechniciansPanelProps) {
  const { locale, t } = useLocale();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [ttlDays, setTtlDays] = useState<number>(PHASE4C_DEFAULTS.TECH_TTL_DAYS);
  const [notes, setNotes] = useState("");
  const [extendDaysByUser, setExtendDaysByUser] = useState<Record<string, number>>({});
  const [revokeTarget, setRevokeTarget] = useState<MaintenanceTechnician | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onCreate({
      email: email.trim(),
      full_name: fullName.trim(),
      password,
      ttl_days: ttlDays,
      notes: notes.trim(),
    });
    setEmail("");
    setFullName("");
    setPassword("");
    setTtlDays(PHASE4C_DEFAULTS.TECH_TTL_DAYS);
    setNotes("");
  }

  return (
    <Paper
      component="section"
      withBorder
      radius="md"
      p="lg"
      data-testid="maintenance-technicians-panel"
    >
      <Stack gap="md">
        <div>
          <Title order={2} size="h5">
            {t.maintTechSectionTitle}
          </Title>
          <Text size="xs" c="dimmed" mt={2}>
            {t.maintTechSectionSubtitle}
          </Text>
        </div>

        <Paper
          component="form"
          withBorder
          radius="md"
          p="md"
          bg="var(--mantine-color-default-hover)"
          onSubmit={handleSubmit}
          data-testid="create-technician-form"
        >
          <Stack gap="sm">
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 5 }} spacing="sm">
              <TextInput
                type="email"
                size="xs"
                required
                withAsterisk={false}
                label={t.maintTechEmailLabel}
                value={email}
                onChange={(e) => setEmail(e.currentTarget.value)}
                placeholder="tech@kuro.dev"
                data-testid="tech-email-input"
              />
              <TextInput
                size="xs"
                required
                withAsterisk={false}
                label={t.maintTechFullNameLabel}
                value={fullName}
                onChange={(e) => setFullName(e.currentTarget.value)}
                placeholder={t.cartNamePlaceholder}
                data-testid="tech-fullname-input"
              />
              <PasswordInput
                size="xs"
                required
                withAsterisk={false}
                minLength={8}
                label={t.maintTechPasswordLabel}
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
                placeholder="••••••••"
                data-testid="tech-password-input"
              />
              <NumberInput
                size="xs"
                required
                withAsterisk={false}
                label={t.maintTechTtlDaysLabel}
                min={PHASE4C_DEFAULTS.MIN_TECH_TTL_DAYS}
                max={PHASE4C_DEFAULTS.MAX_TECH_TTL_DAYS}
                allowDecimal={false}
                value={ttlDays}
                onChange={(val) =>
                  setTtlDays(
                    typeof val === "number" ? val : Number(val) || PHASE4C_DEFAULTS.TECH_TTL_DAYS
                  )
                }
                data-testid="tech-ttl-input"
              />
              <TextInput
                size="xs"
                label={t.maintTechNotesLabel}
                value={notes}
                onChange={(e) => setNotes(e.currentTarget.value)}
                placeholder={t.maintTechNotesLabel}
                data-testid="tech-notes-input"
              />
            </SimpleGrid>

            <Group justify="flex-start">
              <Button
                type="submit"
                size="xs"
                loading={busy}
                disabled={busy}
                data-testid="create-tech-submit-btn"
                leftSection={<UserPlus className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.maintCreateTechBtn}
              </Button>
            </Group>
          </Stack>
        </Paper>

        {technicians.length === 0 ? (
          <Paper withBorder radius="md" p="md" style={{ borderStyle: "dashed" }}>
            <Text size="xs" c="dimmed" ta="center">
              {t.maintTechEmpty}
            </Text>
          </Paper>
        ) : (
          <Table.ScrollContainer minWidth={620}>
            <Table highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.maintColTechnician}</Table.Th>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.maintColStatus}</Table.Th>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.maintColExpires}</Table.Th>
                  <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                    {t.maintColActions}
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {technicians.map((tech) => {
                  const statusValue = tech.is_revoked
                    ? "revoked"
                    : tech.is_expired
                      ? "expired"
                      : "active";
                  const nextDays = extendDaysByUser[tech.user_id] ?? PHASE4C_DEFAULTS.TECH_TTL_DAYS;
                  return (
                    <Table.Tr key={tech.user_id} data-testid={`tech-row-${tech.user_id}`}>
                      <Table.Td>
                        <Text fw={600} size="xs">
                          {tech.full_name}
                        </Text>
                        <Text ff="monospace" size="11px" c="dimmed">
                          {tech.email}
                        </Text>
                        {tech.notes && (
                          <Text size="11px" c="dimmed">
                            {tech.notes}
                          </Text>
                        )}
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <StatusBadge value={statusValue} size="xs" />
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <Text ff="monospace" size="11px" c="dimmed">
                          {formatLocalizedDateTime(tech.expires_at, locale)}
                        </Text>
                      </Table.Td>
                      <Table.Td ta="right">
                        {!tech.is_revoked && tech.status !== "revoked" && (
                          <Group justify="flex-end" gap="xs" wrap="nowrap">
                            <NumberInput
                              size="xs"
                              w={68}
                              min={PHASE4C_DEFAULTS.MIN_TECH_TTL_DAYS}
                              max={PHASE4C_DEFAULTS.MAX_TECH_TTL_DAYS}
                              allowDecimal={false}
                              hideControls
                              value={nextDays}
                              onChange={(val) =>
                                setExtendDaysByUser((prev) => ({
                                  ...prev,
                                  [tech.user_id]: typeof val === "number" ? val : Number(val) || 1,
                                }))
                              }
                              aria-label={t.maintTechTtlDaysLabel}
                            />
                            <Button
                              type="button"
                              variant="default"
                              size="compact-xs"
                              disabled={busy}
                              onClick={() => void onExtend(tech.user_id, nextDays)}
                              data-testid={`extend-tech-${tech.user_id}`}
                              leftSection={<Clock className="h-3 w-3" aria-hidden="true" />}
                            >
                              {t.maintTechExtendBtn}
                            </Button>
                            <Button
                              type="button"
                              variant="light"
                              color="red"
                              size="compact-xs"
                              disabled={busy}
                              onClick={() => setRevokeTarget(tech)}
                              data-testid={`revoke-tech-${tech.user_id}`}
                              leftSection={<ShieldOff className="h-3 w-3" aria-hidden="true" />}
                            >
                              {t.maintTechRevokeBtn}
                            </Button>
                          </Group>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}

        <ConfirmDangerModal
          open={Boolean(revokeTarget)}
          title={t.maintTechRevokeTitle}
          description={
            revokeTarget
              ? `${t.maintTechRevokeDesc} (${revokeTarget.email})`
              : t.maintTechRevokeDesc
          }
          confirmLabel={t.maintTechRevokeBtn}
          loading={busy}
          onConfirm={async () => {
            if (!revokeTarget) return;
            const targetId = revokeTarget.user_id;
            await onRevoke(targetId);
            setRevokeTarget(null);
          }}
          onCancel={() => setRevokeTarget(null)}
        />
      </Stack>
    </Paper>
  );
}
