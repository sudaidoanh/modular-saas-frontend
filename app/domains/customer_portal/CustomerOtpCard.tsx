import React from "react";
import { Alert, Anchor, Badge, Button, Paper, Stack, Text, TextInput, Title } from "@mantine/core";
import { CheckCircle2, ExternalLink, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { SEO_DEFAULTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";

interface CustomerOtpCardProps {
  email: string;
  otpCode: string;
  otpSent: boolean;
  sandboxHint: string | null;
  requestingOtp: boolean;
  verifyingOtp: boolean;
  accent?: string;
  onEmailChange: (value: string) => void;
  onOtpCodeChange: (value: string) => void;
  onRequestOtp: (e: React.FormEvent) => void;
  onVerifyOtp: (e: React.FormEvent) => void;
}

export function CustomerOtpCard({
  email,
  otpCode,
  otpSent,
  sandboxHint,
  requestingOtp,
  verifyingOtp,
  accent = SEO_DEFAULTS.DEFAULT_ACCENT,
  onEmailChange,
  onOtpCodeChange,
  onRequestOtp,
  onVerifyOtp,
}: CustomerOtpCardProps) {
  const { locale, t } = useLocale();
  const step1Label = locale === "vi" ? "Bước 1 · Mã OTP" : "Step 1 · OTP";
  const step2Label = locale === "vi" ? "Bước 2 · Mã 6 chữ số" : "Step 2 · 6-Digit Code";
  const otpInputLabel = locale === "vi" ? "Mã xác thực 6 chữ số" : "6-Digit Verification Code";
  const otpSentText = locale === "vi" ? "Đã gửi mã xác thực tới" : "Verification code sent to";

  return (
    <Stack maw={520} mx="auto" w="100%" gap="lg">
      <Paper component="section" withBorder radius="lg" p={{ base: "md", sm: "xl" }}>
        <Stack gap="md">
          <Stack gap={6}>
            <Badge
              variant="light"
              color="teal"
              size="sm"
              ff="monospace"
              w="fit-content"
              leftSection={<Mail className="h-3 w-3" aria-hidden="true" />}
            >
              {step1Label}
            </Badge>
            <Text size="sm" c="dimmed" lh={1.6}>
              {t.myPortalSubtitle}
            </Text>
          </Stack>

          <form onSubmit={onRequestOtp}>
            <Stack gap="md">
              <TextInput
                id="customer-portal-email"
                type="email"
                required
                autoComplete="email"
                label={t.emailLabel}
                placeholder="buyer@example.com"
                value={email}
                onChange={(e) => onEmailChange(e.currentTarget.value)}
              />

              <Button
                type="submit"
                fullWidth
                loading={requestingOtp}
                leftSection={<Mail className="h-4 w-4" aria-hidden="true" />}
                style={{ backgroundColor: accent, color: "#ffffff" }}
              >
                {t.myPortalRequestOtpBtn}
              </Button>
            </Stack>
          </form>

          {otpSent && (
            <Alert
              color="teal"
              variant="light"
              radius="md"
              icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              data-testid="otp-requested-notice"
            >
              <Stack gap="xs">
                <Text size="xs" fw={600}>
                  {otpSentText}{" "}
                  <Text component="span" ff="monospace">
                    {email.trim()}
                  </Text>
                </Text>
                <Anchor
                  href={SEO_DEFAULTS.DEFAULT_MAILPIT_URL}
                  target="_blank"
                  rel="noreferrer"
                  size="xs"
                  fw={600}
                  className="inline-flex items-center gap-1"
                >
                  {t.mailpitInbox}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </Anchor>

                {sandboxHint && (
                  <Paper withBorder radius="sm" px="sm" py={6} data-testid="otp-sandbox-hint">
                    <Text size="xs" ff="monospace">
                      Sandbox OTP:{" "}
                      <Text component="strong" fw={700} c="teal">
                        {sandboxHint}
                      </Text>
                    </Text>
                  </Paper>
                )}
              </Stack>
            </Alert>
          )}
        </Stack>
      </Paper>

      {otpSent && (
        <Paper component="section" withBorder radius="lg" p={{ base: "md", sm: "xl" }}>
          <Stack gap="md">
            <Stack gap={6}>
              <Badge
                variant="light"
                color="gray"
                size="sm"
                ff="monospace"
                w="fit-content"
                leftSection={<KeyRound className="h-3 w-3" aria-hidden="true" />}
              >
                {step2Label}
              </Badge>
              <Title order={2} size="h4">
                {t.myPortalVerifyBtn}
              </Title>
            </Stack>

            <form onSubmit={onVerifyOtp}>
              <Stack gap="md">
                <TextInput
                  id="customer-portal-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  label={otpInputLabel}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => onOtpCodeChange(e.currentTarget.value)}
                  styles={{
                    input: {
                      fontFamily: "var(--mantine-font-family-monospace)",
                      letterSpacing: "0.3em",
                      fontSize: "1rem",
                    },
                  }}
                />

                <Button
                  type="submit"
                  fullWidth
                  loading={verifyingOtp}
                  leftSection={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
                >
                  {t.myPortalVerifyBtn}
                </Button>
              </Stack>
            </form>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
