import { Button } from "@mantine/core";
import { Globe } from "lucide-react";
import { useLocale } from "./LocaleContext";

export function LanguageSwitcher() {
  const { locale, toggleLocale } = useLocale();
  return (
    <Button
      type="button"
      variant="default"
      size="xs"
      radius="xl"
      leftSection={
        <Globe
          className="h-3.5 w-3.5"
          style={{ color: "var(--mantine-color-teal-text)" }}
          aria-hidden="true"
        />
      }
      onClick={toggleLocale}
      aria-label="Switch language"
      className="shrink-0 font-mono"
    >
      <span>{locale === "en" ? "EN / VI" : "VI / EN"}</span>
    </Button>
  );
}
