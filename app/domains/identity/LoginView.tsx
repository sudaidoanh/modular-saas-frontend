import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  Alert,
  Anchor,
  Button,
  Center,
  Container,
  Divider,
  Group,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { Lock } from "lucide-react";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, DEMO_ACCOUNTS, DEMO_PASSWORD } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import { detectBrowserHostMode, hubUrl, type HostMode } from "~/core/tenant/tenantHost";
import { ThemeToggle } from "~/core/ui/ThemeToggle";
import { DemoRoleButtons } from "./DemoRoleButtons";

function formatHostLabel(mode: HostMode | null): string {
  if (!mode) return "";
  if (mode.kind === "company") return `${mode.slug}.localhost`;
  if (mode.kind === "platform") return "platform.localhost";
  return "localhost";
}

function defaultEmailForHost(mode: HostMode): string {
  if (mode.kind === "platform") return DEMO_ACCOUNTS[0].email;
  if (mode.kind === "company") {
    const slugHint = mode.slug.split("-")[0]?.toLowerCase() ?? "";
    const matched = DEMO_ACCOUNTS.find(
      (a) => a.email !== DEMO_ACCOUNTS[0].email && a.email.toLowerCase().includes(slugHint)
    );
    return matched ? matched.email : DEMO_ACCOUNTS[1].email;
  }
  return DEMO_ACCOUNTS[0].email;
}

export function LoginView({ redirectTo = APP_ROUTES.ADMIN }: { redirectTo?: string }) {
  const { login } = useAuth();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [hostMode, setHostMode] = useState<HostMode | null>(null);
  const [backHref, setBackHref] = useState<string>(APP_ROUTES.HOME);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const tRef = useRef(t);
  tRef.current = t;

  const form = useForm({
    mode: "controlled",
    initialValues: { email: "", password: DEMO_PASSWORD },
    validate: {
      email: (val) =>
        /^\S+@\S+\.\S+$/.test(val.trim()) ? null : tRef.current.validationInvalidEmail,
      password: (val) => (val.trim().length > 0 ? null : tRef.current.validationPasswordRequired),
    },
  });

  const setFieldValueRef = useRef(form.setFieldValue);
  setFieldValueRef.current = form.setFieldValue;

  useEffect(() => {
    const detected = detectBrowserHostMode();
    setHostMode(detected);
    setFieldValueRef.current("email", defaultEmailForHost(detected));
    setBackHref(hubUrl());
  }, []);

  async function submit(targetEmail: string, targetPass: string) {
    setError("");
    setSubmitting(true);
    try {
      await login(targetEmail, targetPass);
      navigate(redirectTo);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  const hostLabel = formatHostLabel(hostMode);

  return (
    <Center mih="100vh" px="md" py="xl">
      <Container size="xs" w="100%" p={0}>
        <Paper withBorder shadow="sm" radius="lg" p="xl">
          <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              <ThemeIcon size="xl" radius="md" color="teal">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </ThemeIcon>
              <div style={{ minWidth: 0 }}>
                <Title order={1} size="h4">
                  {t.signIn}
                </Title>
                <Text size="xs" c="dimmed" ff="monospace" truncate mih={16}>
                  {hostLabel}
                </Text>
              </div>
            </Group>
            <Group gap="xs" wrap="nowrap">
              <ThemeToggle />
              <LanguageSwitcher />
            </Group>
          </Group>

          {error && (
            <Alert color="red" variant="light" radius="md" mt="md">
              {error}
            </Alert>
          )}

          <form
            onSubmit={form.onSubmit((values) => submit(values.email, values.password))}
            noValidate
          >
            <Stack gap="sm" mt="lg">
              <TextInput label="Email" type="email" required {...form.getInputProps("email")} />
              <PasswordInput label="Password" required {...form.getInputProps("password")} />
              <Button type="submit" fullWidth loading={submitting} mt="xs">
                {t.signIn}
              </Button>
            </Stack>
          </form>

          {hostMode !== null && (
            <>
              <Divider my="lg" />
              <DemoRoleButtons
                hostMode={hostMode}
                onSelect={(selectedEmail) => {
                  form.setValues({ email: selectedEmail, password: DEMO_PASSWORD });
                  void submit(selectedEmail, DEMO_PASSWORD);
                }}
              />
            </>
          )}

          <Center mt="lg">
            <Anchor href={backHref} size="xs" c="dimmed">
              {t.backToHub}
            </Anchor>
          </Center>
        </Paper>
      </Container>
    </Center>
  );
}
