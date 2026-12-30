import { useEffect } from "react";
import { Button, Group, Modal, Text, ThemeIcon } from "@mantine/core";
import { AlertTriangle } from "lucide-react";
import { useLocale } from "../i18n/LocaleContext";

export interface ConfirmDangerModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning";
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDangerModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDangerModalProps) {
  const { t } = useLocale();

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || loading || event.isComposing) return;
      const target = event.target;
      if (
        target instanceof Element &&
        (target.getAttribute("data-mantine-stop-propagation") === "true" ||
          target.closest('[data-mantine-stop-propagation="true"]'))
      ) {
        return;
      }
      onCancel();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const isWarning = variant === "warning";
  const accentColor = isWarning ? "orange" : "red";

  return (
    <Modal
      opened={open}
      onClose={() => {
        if (!loading) {
          onCancel();
        }
      }}
      centered
      radius="lg"
      size="md"
      withCloseButton
      closeButtonProps={{ "aria-label": "Close", disabled: loading }}
      closeOnEscape={false}
      closeOnClickOutside={!loading}
      overlayProps={
        {
          backgroundOpacity: 0.5,
          blur: 2,
          "data-testid": "confirm-danger-backdrop",
        } as never
      }
      title={
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon variant="light" color={accentColor} radius="xl" size="lg">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </ThemeIcon>
          <Text fw={600} size="md">
            {title}
          </Text>
        </Group>
      }
    >
      <Text size="sm" c="dimmed" lh={1.6}>
        {description}
      </Text>

      <Group justify="flex-end" gap="sm" mt="lg">
        <Button variant="default" size="xs" disabled={loading} onClick={onCancel}>
          {cancelLabel || t.cancelAction}
        </Button>
        <Button
          color={accentColor}
          size="xs"
          loading={loading}
          disabled={loading}
          onClick={() => void onConfirm()}
        >
          {confirmLabel || t.confirmAction}
        </Button>
      </Group>
    </Modal>
  );
}
