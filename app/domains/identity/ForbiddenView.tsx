import { Link, useLocation, useNavigate } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Center,
  Container,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { ArrowLeft, Home, LogIn, ShieldAlert } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import { localizeHttpErrorMessage } from "~/core/ui/HttpErrorFormatter";
import { RequestIdBadge } from "~/core/ui/RequestIdBadge";
import { ThemeToggle } from "~/core/ui/ThemeToggle";

interface ForbiddenLocationState {
  from?: string;
  detail?: string;
  requestId?: string;
}

export function ForbiddenView() {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as ForbiddenLocationState | null) ?? null;
  const localizedDetail = state?.detail
    ? localizeHttpErrorMessage(state.detail, 403, locale, t)
    : null;

  return (
    <Center mih="100vh" px="md" py="xl">
      <Container size="sm" w="100%" p={0}>
        <Paper withBorder shadow="sm" radius="lg" p="xl" data-testid="forbidden-view">
          <Group justify="space-between" align="center" mb="lg">
            <Badge color="red" variant="light" size="lg" ff="monospace">
              403
            </Badge>
            <Group gap="xs" wrap="nowrap">
              <ThemeToggle />
              <LanguageSwitcher />
            </Group>
          </Group>

          <Stack align="center" ta="center" gap="md">
            <ThemeIcon size={56} radius="xl" color="red" variant="light">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </ThemeIcon>

            <Title order={1} size="h2">
              {t.http403PageTitle}
            </Title>

            <Text size="sm" c="dimmed" maw={440}>
              {t.http403PageDesc}
            </Text>

            {localizedDetail && (
              <Alert
                color="red"
                variant="light"
                radius="md"
                w="100%"
                title={t.http403ReasonLabel}
                data-testid="forbidden-reason-alert"
              >
                {localizedDetail}
              </Alert>
            )}

            {state?.requestId && (
              <Group justify="center" data-testid="forbidden-request-id">
                <RequestIdBadge requestId={state.requestId} showLabel />
              </Group>
            )}

            <Group justify="center" gap="sm" mt="sm" wrap="wrap">
              <Button
                type="button"
                variant="default"
                leftSection={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                onClick={() => navigate(-1)}
              >
                {t.http403GoBack}
              </Button>
              <Button
                component={Link}
                to={APP_ROUTES.HOME}
                variant="light"
                leftSection={<Home className="h-4 w-4" aria-hidden="true" />}
              >
                {t.http403BackHome}
              </Button>
              <Button
                component={Link}
                to={APP_ROUTES.LOGIN}
                leftSection={<LogIn className="h-4 w-4" aria-hidden="true" />}
              >
                {t.http403SwitchAccount}
              </Button>
            </Group>
          </Stack>
        </Paper>
      </Container>
    </Center>
  );
}
