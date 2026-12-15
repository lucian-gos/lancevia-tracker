import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";
import { resolve } from "node:path";

const BUILD_TIME_SETTINGS = ["LANCEVIA_ISSUER", "LANCEVIA_API_URL", "LANCEVIA_WEB_URL"];

const buildTimeDefines = Object.fromEntries(
  BUILD_TIME_SETTINGS.filter((name) => process.env[name]).map((name) => [
    `process.env.${name}`,
    JSON.stringify(process.env[name]),
  ])
);

export default defineConfig({
  main: { define: buildTimeDefines },
  preload: {},
  renderer: {
    resolve: {
      alias: { "@": resolve("src/renderer/src") },
    },
    plugins: [react(), tailwindcss()],
  },
});
