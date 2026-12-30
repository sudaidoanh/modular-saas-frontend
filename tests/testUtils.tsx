import React from "react";
import {
  Drawer,
  MantineProvider,
  Modal,
  Popover,
  Tooltip,
  mergeThemeOverrides,
} from "@mantine/core";
import { DatesProvider } from "@mantine/dates";
import { render, type RenderOptions } from "@testing-library/react";
import "dayjs/locale/en";
import "dayjs/locale/vi";
import { mantineTheme } from "~/core/theme/mantineTheme";

const testTheme = mergeThemeOverrides(mantineTheme, {
  respectReducedMotion: true,
  components: {
    Drawer: Drawer.extend({ defaultProps: { transitionProps: { duration: 0 } } }),
    Modal: Modal.extend({ defaultProps: { transitionProps: { duration: 0 } } }),
    Popover: Popover.extend({ defaultProps: { transitionProps: { duration: 0 } } }),
    Tooltip: Tooltip.extend({ defaultProps: { transitionProps: { duration: 0 } } }),
  },
});

export function MantineTestWrapper({ children }: { children: React.ReactNode }) {
  return (
    <MantineProvider
      theme={testTheme}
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
