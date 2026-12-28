import { MantineProvider } from "@mantine/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
// The "layer" files let our own styles.css win over Mantine's styles.
import "@mantine/core/styles.layer.css";
import "@mantine/dates/styles.layer.css";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MantineProvider forceColorScheme="light" theme={{ fontFamily: "system-ui, sans-serif", respectReducedMotion: true }}>
      <App />
    </MantineProvider>
  </StrictMode>,
);
