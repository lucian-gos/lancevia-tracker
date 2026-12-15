import { ipcMain, shell, type BrowserWindow } from "electron";
import { CHANNELS } from "../shared/bridge";
import { createApiClient } from "./api/client";
import { listContracts, workDiaryUrl } from "./api/contracts";
import { createSession } from "./auth/create-session";
import { CONFIG } from "./config";
import { createClock } from "./tracking/clock";
import { createTracking } from "./tracking/create-tracking";

export function registerIpc(window: () => BrowserWindow | undefined) {
  const notify = (channel: string, payload: unknown) => {
    const target = window();
    if (target && !target.isDestroyed()) target.webContents.send(channel, payload);
  };
  const session = createSession();
  const clock = createClock();
  const api = createApiClient(CONFIG.apiUrl, session.accessToken, clock.observe);
  const tracking = createTracking({
    api,
    now: clock.now,
    publishCapture: (capture) => notify(CHANNELS.onCapture, capture),
    publishReport: (report) => notify(CHANNELS.onReport, report),
  });
  const restored = session.restore();

  ipcMain.handle(CHANNELS.getSession, async () => {
    await restored;
    return session.current();
  });
  ipcMain.handle(CHANNELS.signIn, () => session.signIn());
  ipcMain.handle(CHANNELS.signOut, () => {
    tracking.reset();
    return session.signOut();
  });

  ipcMain.handle(CHANNELS.listContracts, (_event, search: string) =>
    listContracts(api, {
      search,
      userId: session.userId(),
      pageSize: CONFIG.contractPageSize,
      now: clock.now(),
    })
  );
  ipcMain.handle(CHANNELS.openWorkDiary, (_event, contractId: string) =>
    shell.openExternal(workDiaryUrl(CONFIG.webUrl, contractId))
  );

  ipcMain.handle(CHANNELS.canTrack, () => tracking.canTrack());
  ipcMain.handle(CHANNELS.getTracking, () => tracking.status());
  ipcMain.handle(CHANNELS.startTracking, (_event, contractId: string) =>
    tracking.start(contractId)
  );
  ipcMain.handle(CHANNELS.stopTracking, () => tracking.stop());
  ipcMain.handle(CHANNELS.setMemo, (_event, contractId: string, memo: string) =>
    tracking.setMemo(contractId, memo)
  );
  ipcMain.handle(CHANNELS.getLatestCapture, () => tracking.latestCapture());
}
