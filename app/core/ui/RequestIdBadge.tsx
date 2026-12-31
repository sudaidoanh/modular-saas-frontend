import { ActionIcon, Badge, CopyButton, Group, Text, Tooltip } from "@mantine/core";
import { Activity, Check, Copy } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";

export interface RequestIdBadgeLabels {
  requestIdLabel: string;
  copyRequestId: string;
  requestIdCopied: string;
  traceRequestId: string;
}

export interface RequestIdBadgeProps {
  requestId?: string | null;
  onTrace?: (requestId: string) => void;
  showLabel?: boolean;
  emptyPlaceholder?: string | null;
  size?: "xs" | "sm";
  labels?: RequestIdBadgeLabels;
}

function shortenRequestId(id: string): string {
  if (id.length <= 14) return id;
  return `${id.slice(0, 8)}…${id.slice(-4)}`;
}

export function RequestIdBadgeView({
  requestId,
  onTrace,
  showLabel = false,
  emptyPlaceholder = null,
  size = "xs",
  labels,
}: Omit<RequestIdBadgeProps, "labels"> & { labels: RequestIdBadgeLabels }) {
  const normalized = requestId?.trim() || "";

  if (!normalized) {
    if (!emptyPlaceholder) return null;
    return (
      <Text size="xs" c="dimmed">
        {emptyPlaceholder}
      </Text>
    );
  }

  return (
    <Group
      gap={4}
      wrap="nowrap"
      display="inline-flex"
      align="center"
      data-testid="request-id-badge"
      data-request-id={normalized}
    >
      {showLabel && (
        <Text size="xs" c="dimmed" fw={500} style={{ whiteSpace: "nowrap" }}>
          {labels.requestIdLabel}:
        </Text>
      )}
      <Tooltip label={normalized} withArrow openDelay={200}>
        <Badge
          variant="light"
          color="gray"
          radius="sm"
          size={size}
          ff="monospace"
          tt="none"
          style={{
            cursor: onTrace ? "pointer" : "default",
            fontWeight: 600,
          }}
          onClick={
            onTrace
              ? (e) => {
                  e.stopPropagation();
                  onTrace(normalized);
                }
              : undefined
          }
        >
          {shortenRequestId(normalized)}
        </Badge>
      </Tooltip>

      <CopyButton value={normalized} timeout={1800}>
        {({ copied, copy }) => (
          <Tooltip label={copied ? labels.requestIdCopied : labels.copyRequestId} withArrow>
            <ActionIcon
              type="button"
              size="xs"
              variant="subtle"
              color={copied ? "teal" : "gray"}
              aria-label={copied ? labels.requestIdCopied : labels.copyRequestId}
              data-testid="request-id-copy-btn"
              onClick={(e) => {
                e.stopPropagation();
                copy();
              }}
            >
              {copied ? (
                <Check className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
            </ActionIcon>
          </Tooltip>
        )}
      </CopyButton>

      {onTrace && (
        <Tooltip label={labels.traceRequestId} withArrow>
          <ActionIcon
            type="button"
            size="xs"
            variant="subtle"
            color="teal"
            aria-label={labels.traceRequestId}
            data-testid="request-id-trace-btn"
            onClick={(e) => {
              e.stopPropagation();
              onTrace(normalized);
            }}
          >
            <Activity className="h-3 w-3" aria-hidden="true" />
          </ActionIcon>
        </Tooltip>
      )}
    </Group>
  );
}

function LocalizedRequestIdBadge(props: Omit<RequestIdBadgeProps, "labels">) {
  const { t } = useLocale();
  return <RequestIdBadgeView {...props} labels={t} />;
}

export function RequestIdBadge({ labels, ...rest }: RequestIdBadgeProps) {
  if (labels) {
    return <RequestIdBadgeView {...rest} labels={labels} />;
  }
  return <LocalizedRequestIdBadge {...rest} />;
}
