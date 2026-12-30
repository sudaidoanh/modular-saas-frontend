import { ActionIcon, useComputedColorScheme, useMantineColorScheme } from "@mantine/core";
import { Moon, Sun } from "lucide-react";
import { useLocale } from "../i18n/LocaleContext";

export function ThemeToggle() {
  const { setColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme("light", {
    getInitialValueInEffect: true,
  });
  const { t } = useLocale();
  const isDark = computedColorScheme === "dark";
  const label = isDark ? t.themeSwitchToLight : t.themeSwitchToDark;

  return (
    <ActionIcon
      variant="default"
      size="md"
      radius="md"
      data-testid="theme-toggle-btn"
      aria-label={label}
      title={label}
      onClick={() => setColorScheme(isDark ? "light" : "dark")}
    >
      {isDark ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </ActionIcon>
  );
}
