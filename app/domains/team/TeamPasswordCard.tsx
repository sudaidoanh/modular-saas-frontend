import React from "react";
import { Alert, Button, Group, Paper, PasswordInput, Stack, Title } from "@mantine/core";
import { KeyRound } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";

interface TeamPasswordCardProps {
  currentPassword: string;
  newPassword: string;
  passwordBusy: boolean;
  passwordMsg: string;
  passwordError: string;
  onCurrentPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onChangePassword: (e: React.FormEvent) => void;
}

export function TeamPasswordCard({
  currentPassword,
  newPassword,
  passwordBusy,
  passwordMsg,
  passwordError,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onChangePassword,
}: TeamPasswordCardProps) {
  const { t } = useLocale();

  return (
    <Paper withBorder radius="md" p="lg" maw={512} component="section">
      <Group gap="xs" mb="md">
        <KeyRound className="h-4 w-4 opacity-60" aria-hidden="true" />
        <Title order={2} size="h5">
          {t.changePasswordTitle}
        </Title>
      </Group>

      {passwordMsg && (
        <Alert color="teal" variant="light" radius="md" mb="sm">
          {passwordMsg}
        </Alert>
      )}
      {passwordError && (
        <Alert color="red" variant="light" radius="md" mb="sm">
          {passwordError}
        </Alert>
      )}

      <form onSubmit={onChangePassword}>
        <Stack gap="sm">
          <PasswordInput
            id="current-password"
            label={t.fieldCurrentPassword}
            value={currentPassword}
            onChange={(e) => onCurrentPasswordChange(e.currentTarget.value)}
            required
            withAsterisk={false}
          />
          <PasswordInput
            id="new-password"
            label={t.fieldNewPassword}
            value={newPassword}
            onChange={(e) => onNewPasswordChange(e.currentTarget.value)}
            required
            withAsterisk={false}
            minLength={8}
          />
          <Group justify="flex-start" mt={4}>
            <Button type="submit" loading={passwordBusy} disabled={passwordBusy} size="xs">
              {t.changePasswordBtn}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}
