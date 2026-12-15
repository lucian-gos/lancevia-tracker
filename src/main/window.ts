import type { BrowserWindowConstructorOptions, WebContents } from "electron";

export const WINDOW_OPTIONS: BrowserWindowConstructorOptions = {
  width: 420,
  height: 720,
  useContentSize: true,
  resizable: false,
  maximizable: false,
  show: false,
  autoHideMenuBar: true,
  titleBarStyle: "hidden",
  titleBarOverlay: { color: "#ffffff", symbolColor: "#202e29", height: 35 },
  webPreferences: {
    contextIsolation: true,
    sandbox: true,
    nodeIntegration: false,
  },
};

export function lockNavigation(contents: WebContents) {
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", (event, url) => {
    if (url !== contents.getURL()) event.preventDefault();
  });
}
