import {
  Button,
  Card,
  Modal,
  NativeSelect,
  Paper,
  Select,
  Table,
  TextInput,
  createTheme,
  type MantineColorsTuple,
} from "@mantine/core";

const enterpriseTeal: MantineColorsTuple = [
  "#eefbf9",
  "#d5f4ef",
  "#a8e8de",
  "#75d9ca",
  "#49c6b4",
  "#28ad9c",
  "#0f766e",
  "#115e59",
  "#134e4a",
  "#0d3b38",
];

export const mantineTheme = createTheme({
  primaryColor: "teal",
  primaryShade: { light: 6, dark: 5 },
  colors: {
    teal: enterpriseTeal,
  },
  fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  fontFamilyMonospace: '"JetBrains Mono", Consolas, monospace',
  headings: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontWeight: "700",
  },
  defaultRadius: "md",
  components: {
    Button: Button.extend({
      defaultProps: {
        radius: "md",
      },
    }),
    Card: Card.extend({
      defaultProps: {
        radius: "md",
        withBorder: true,
      },
    }),
    Paper: Paper.extend({
      defaultProps: {
        radius: "md",
      },
    }),
    Modal: Modal.extend({
      defaultProps: {
        radius: "lg",
        centered: true,
      },
    }),
    Table: Table.extend({
      defaultProps: {
        highlightOnHover: true,
        verticalSpacing: "sm",
      },
    }),
    TextInput: TextInput.extend({
      defaultProps: {
        radius: "md",
      },
    }),
    Select: Select.extend({
      defaultProps: {
        radius: "md",
      },
    }),
    NativeSelect: NativeSelect.extend({
      defaultProps: {
        radius: "md",
      },
    }),
  },
});
