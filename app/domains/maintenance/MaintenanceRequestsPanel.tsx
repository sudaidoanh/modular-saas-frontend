import React, { useState } from "react";
import {
  Badge,
  Button,
  Grid,
  Group,
  NativeSelect,
  NumberInput,
  Paper,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { CheckCircle2, Eye, Send, ShieldOff, XCircle } from "lucide-react";
import { PHASE4C_DEFAULTS, TRACEABLE_MODULES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { MaintenanceAccessRequest } from "~/core/schemas";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface MaintenanceRequestsPanelProps {
  requests: MaintenanceAccessRequest[];
  canManage: boolean;
  canRequest: boolean;
  busy: boolean;
  activeModule: string | null;
  onCreateRequest: (payload: {
    module_code: string;
    requested_duration_hours: number;
    reason: string;
  }) => Promise<void>;
  onApprove: (requestId: string) => Promise<void>;
  onReject: (requestId: string) => Promise<void>;
  onRevoke: (requestId: string) => Promise<void>;
  onInspect: (moduleCode: string) => void;
}

export function MaintenanceRequestsPanel({
  requests,
  canManage,
  canRequest,
  busy,
  activeModule,
  onCreateRequest,
  onApprove,
  onReject,
  onRevoke,
  onInspect,
}: MaintenanceRequestsPanelProps) {
  const { locale, t } = useLocale();
  const [moduleCode, setModuleCode] = useState<string>(TRACEABLE_MODULES[0]);
  const [durationHours, setDurationHours] = useState<number>(
    PHASE4C_DEFAULTS.REQUEST_DURATION_HOURS
  );
  const [reason, setReason] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onCreateRequest({
      module_code: moduleCode,
      requested_duration_hours: durationHours,
      reason: reason.trim(),
    });
    setReason("");
  }

  return (
    <Paper
      component="section"
      withBorder
      radius="md"
      p="lg"
      data-testid="maintenance-requests-panel"
    >
      <Stack gap="md">
        <div>
          <Title order={2} size="h5">
            {t.maintReqSectionTitle}
          </Title>
          <Text size="xs" c="dimmed" mt={2}>
            {t.maintReqSectionSubtitle}
          </Text>
        </div>

        {canRequest && (
          <Paper
            component="form"
            withBorder
            radius="md"
            p="md"
            bg="var(--mantine-color-default-hover)"
            onSubmit={handleSubmit}
            data-testid="create-access-request-form"
          >
            <Stack gap="sm">
              <Grid gutter="sm">
                <Grid.Col span={{ base: 12, sm: 4 }}>
                  <NativeSelect
                    size="xs"
                    label={t.maintReqModuleLabel}
                    value={moduleCode}
                    onChange={(e) => setModuleCode(e.currentTarget.value)}
                    data={[...TRACEABLE_MODULES]}
                    data-testid="request-module-select"
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 4 }}>
                  <NumberInput
                    size="xs"
                    label={t.maintReqDurationHoursLabel}
                    min={1}
                    max={720}
                    allowDecimal={false}
                    value={durationHours}
                    onChange={(val) =>
                      setDurationHours(
                        typeof val === "number"
                          ? val
                          : Number(val) || PHASE4C_DEFAULTS.REQUEST_DURATION_HOURS
                      )
                    }
                    data-testid="request-duration-input"
                  />
                </Grid.Col>
                <Grid.Col span={12}>
                  <TextInput
                    size="xs"
                    required
                    withAsterisk={false}
                    label={t.maintReqReasonLabel}
                    value={reason}
                    onChange={(e) => setReason(e.currentTarget.value)}
                    placeholder={t.maintReqReasonPlaceholder}
                    data-testid="request-reason-input"
                  />
                </Grid.Col>
              </Grid>

              <Group justify="flex-start">
                <Button
                  type="submit"
                  size="xs"
                  color="teal"
                  loading={busy}
                  disabled={busy}
                  data-testid="submit-access-request-btn"
                  leftSection={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t.maintReqSubmitBtn}
                </Button>
              </Group>
            </Stack>
          </Paper>
        )}

        {requests.length === 0 ? (
          <Paper withBorder radius="md" p="md" style={{ borderStyle: "dashed" }}>
            <Text size="xs" c="dimmed" ta="center">
              {t.maintReqEmpty}
            </Text>
          </Paper>
        ) : (
          <Table.ScrollContainer minWidth={620}>
            <Table highlightOnHover verticalSpacing="xs" horizontalSpacing="sm" fz="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.maintColTechnician}</Table.Th>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.maintColModule}</Table.Th>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.maintColReason}</Table.Th>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.maintColStatus}</Table.Th>
                  <Table.Th style={{ whiteSpace: "nowrap" }}>{t.maintColExpires}</Table.Th>
                  <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                    {t.maintColActions}
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {requests.map((req) => (
                  <Table.Tr key={req.id} data-testid={`request-row-${req.id}`}>
                    <Table.Td>
                      <Text fw={600} size="xs">
                        {req.technician_name}
                      </Text>
                      <Text ff="monospace" size="11px" c="dimmed">
                        {req.technician_email}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <Badge variant="light" color="teal" radius="sm" size="xs" ff="monospace">
                        {req.module_code}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" c="dimmed" maw={260}>
                        {req.reason || "—"}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <StatusBadge value={req.effective_status} size="xs" />
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <Text ff="monospace" size="11px" c="dimmed">
                        {formatLocalizedDateTime(req.expires_at, locale)}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Group justify="flex-end" gap="xs" wrap="nowrap">
                        {req.effective_status === "approved" && (
                          <Button
                            type="button"
                            size="compact-xs"
                            color="teal"
                            variant={activeModule === req.module_code ? "filled" : "light"}
                            onClick={() => onInspect(req.module_code)}
                            data-testid={`inspect-module-${req.module_code}`}
                            leftSection={<Eye className="h-3 w-3" aria-hidden="true" />}
                          >
                            {t.maintReqInspectBtn}
                          </Button>
                        )}
                        {canManage && req.effective_status === "pending" && (
                          <>
                            <Button
                              type="button"
                              size="compact-xs"
                              color="teal"
                              disabled={busy}
                              onClick={() => void onApprove(req.id)}
                              data-testid={`approve-request-${req.id}`}
                              leftSection={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                            >
                              {t.maintReqApproveBtn}
                            </Button>
                            <Button
                              type="button"
                              size="compact-xs"
                              variant="light"
                              color="red"
                              disabled={busy}
                              onClick={() => void onReject(req.id)}
                              data-testid={`reject-request-${req.id}`}
                              leftSection={<XCircle className="h-3 w-3" aria-hidden="true" />}
                            >
                              {t.maintReqRejectBtn}
                            </Button>
                          </>
                        )}
                        {canManage && req.effective_status === "approved" && (
                          <Button
                            type="button"
                            size="compact-xs"
                            variant="default"
                            disabled={busy}
                            onClick={() => void onRevoke(req.id)}
                            data-testid={`revoke-request-${req.id}`}
                            leftSection={<ShieldOff className="h-3 w-3" aria-hidden="true" />}
                          >
                            {t.maintReqRevokeBtn}
                          </Button>
                        )}
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Stack>
    </Paper>
  );
}
