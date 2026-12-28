import { createTheme, MantineProvider } from "@mantine/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@fontsource-variable/plus-jakarta-sans";
// The "layer" files let our own styles.css win over Mantine's styles.
import "@mantine/core/styles.layer.css";
import "@mantine/dates/styles.layer.css";
import "./styles.css";

const theme = createTheme({
  fontFamily: "var(--font)",
  colors: {
    violet: [
      "#f3effb", "#e4daf6", "#cdbcf0", "#b69ce9", "#a78bfa",
      "#8660d6", "#6d3fc0", "#5a2aa8", "#4c1d95", "#3b1675",
    ],
  },
  primaryColor: "violet",
  primaryShade: 8,
  defaultRadius: 12,
  components: { Skeleton: { defaultProps: { radius: 8 } } },
  respectReducedMotion: true,
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MantineProvider forceColorScheme="light" theme={theme}>
      <App />
    </MantineProvider>
  </StrictMode>,
);
