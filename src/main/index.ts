import { app, BrowserWindow } from "electron";
import { join } from "node:path";
import { registerIpc } from "./ipc";
import { lockNavigation, WINDOW_OPTIONS } from "./window";

function createWindow() {
  const window = new BrowserWindow({
    ...WINDOW_OPTIONS,
    icon: join(__dirname, "../../resources/icon.png"),
    webPreferences: {
      ...WINDOW_OPTIONS.webPreferences,
      preload: join(__dirname, "../preload/index.js"),
    },
  });
  lockNavigation(window.webContents);
  window.once("ready-to-show", () => window.show());

  const devServerUrl = process.env.ELECTRON_RENDERER_URL;
  if (!app.isPackaged && devServerUrl) {
    void window.loadURL(devServerUrl);
  } else {
    void window.loadFile(join(__dirname, "../renderer/index.html"));
  }
  return window;
}

function start() {
  let window: BrowserWindow | undefined;

  app.on("second-instance", () => {
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.on("window-all-closed", () => app.quit());

  void app.whenReady().then(() => {
    registerIpc(() => window);
    window = createWindow();
  });
}

if (app.requestSingleInstanceLock()) {
  start();
} else {
  app.quit();
}
