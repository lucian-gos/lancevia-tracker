import { contextBridge, ipcRenderer } from "electron";
import { CHANNELS, type TrackerBridge } from "../shared/bridge";

function subscribe<T>(channel: string, listener: (value: T) => void) {
  const forward = (_event: unknown, value: T) => listener(value);
  ipcRenderer.on(channel, forward);
  return () => void ipcRenderer.removeListener(channel, forward);
}

const bridge: TrackerBridge = {
  getSession: () => ipcRenderer.invoke(CHANNELS.getSession),
  signIn: () => ipcRenderer.invoke(CHANNELS.signIn),
  signOut: () => ipcRenderer.invoke(CHANNELS.signOut),
  listContracts: (query) => ipcRenderer.invoke(CHANNELS.listContracts, query),
  openWorkDiary: (contractId) => ipcRenderer.invoke(CHANNELS.openWorkDiary, contractId),
  getTracking: () => ipcRenderer.invoke(CHANNELS.getTracking),
  startTracking: (contractId) => ipcRenderer.invoke(CHANNELS.startTracking, contractId),
  stopTracking: () => ipcRenderer.invoke(CHANNELS.stopTracking),
  canTrack: () => ipcRenderer.invoke(CHANNELS.canTrack),
  setMemo: (contractId, memo) => ipcRenderer.invoke(CHANNELS.setMemo, contractId, memo),
  getLatestCapture: () => ipcRenderer.invoke(CHANNELS.getLatestCapture),
  onCapture: (listener) => subscribe(CHANNELS.onCapture, listener),
  onReport: (listener) => subscribe(CHANNELS.onReport, listener),
};

contextBridge.exposeInMainWorld("tracker", bridge);
