import React from "react";
import { MantineProvider } from "@mantine/core";
import { DatesProvider } from "@mantine/dates";
import { render, type RenderOptions } from "@testing-library/react";
import "dayjs/locale/en";
import "dayjs/locale/vi";
import { mantineTheme } from "~/core/theme/mantineTheme";

export function MantineTestWrapper({ children }: { children: React.ReactNode }) {
  return (
    <MantineProvider
      theme={mantineTheme}
      env="test"
      withCssVariables={false}
      withGlobalClasses={false}
    >
      <DatesProvider settings={{ locale: "en", firstDayOfWeek: 1 }}>{children}</DatesProvider>
    </MantineProvider>
  );
}

export function renderWithMantine(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, "wrapper">
) {
  return render(ui, { wrapper: MantineTestWrapper, ...options });
}
