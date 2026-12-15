import type { WebContents } from "electron";
import { describe, expect, it, vi } from "vitest";
import { lockNavigation, WINDOW_OPTIONS } from "./window";

const APP_URL = "file:///app/index.html";

function lockedContents() {
  const contents = {
    setWindowOpenHandler: vi.fn(),
    on: vi.fn(),
    getURL: () => APP_URL,
  };
  lockNavigation(contents as unknown as WebContents);
  return contents;
}

function navigate(url: string) {
  const event = { preventDefault: vi.fn() };
  lockedContents().on.mock.calls[0][1](event, url);
  return event.preventDefault;
}

describe("window security", () => {
  it("gives the page no Node access", () => {
    expect(WINDOW_OPTIONS.webPreferences).toMatchObject({
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    });
  });

  it("opens no other window", () => {
    const openHandler = lockedContents().setWindowOpenHandler.mock.calls[0][0];

    expect(openHandler()).toEqual({ action: "deny" });
  });

  it("stays on the app page", () => {
    expect(navigate("https://example.com")).toHaveBeenCalled();
    expect(navigate(APP_URL)).not.toHaveBeenCalled();
  });
});
