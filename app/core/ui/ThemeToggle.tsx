import { useEffect, useState } from "react";
import { ActionIcon, Box, useComputedColorScheme, useMantineColorScheme } from "@mantine/core";
import { Moon, Sun } from "lucide-react";
import { useLocale } from "../i18n/LocaleContext";

export function ThemeToggle() {
  const { setColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme("light", {
    getInitialValueInEffect: true,
  });
  const { t } = useLocale();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && computedColorScheme === "dark";
  const label = isDark ? t.themeSwitchToLight : t.themeSwitchToDark;

  return (
    <ActionIcon
      variant="default"
      size="md"
      radius="md"
      data-testid="theme-toggle-btn"
      aria-label={label}
      title={label}
      onClick={() => setColorScheme(computedColorScheme === "dark" ? "light" : "dark")}
    >
      <Box component="span" lightHidden className="inline-flex">
        <Sun className="h-4 w-4" aria-hidden="true" />
      </Box>
      <Box component="span" darkHidden className="inline-flex">
        <Moon className="h-4 w-4" aria-hidden="true" />
      </Box>
    </ActionIcon>
  );
}
