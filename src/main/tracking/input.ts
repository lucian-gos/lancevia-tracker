import { uIOhook } from "uiohook-napi";
import type { InputKind } from "./activity";

export const inputListener = {
  start(record: (kind: InputKind) => void) {
    uIOhook.on("keyup", () => record("key"));
    uIOhook.on("mousedown", () => record("click"));
    uIOhook.on("wheel", () => record("scroll"));
    uIOhook.on("mousemove", () => record("move"));
    uIOhook.start();
  },
  stop() {
    uIOhook.removeAllListeners();
    uIOhook.stop();
  },
};
