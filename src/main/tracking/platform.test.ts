import { describe, expect, it } from "vitest";
import { canTrack } from "./platform";

describe("canTrack", () => {
  it("allows Windows and Linux X11", () => {
    expect(canTrack("win32", {})).toBe(true);
    expect(canTrack("linux", { XDG_SESSION_TYPE: "x11" })).toBe(true);
  });

  it("refuses Wayland and other systems", () => {
    expect(canTrack("linux", { XDG_SESSION_TYPE: "wayland" })).toBe(false);
    expect(canTrack("linux", { WAYLAND_DISPLAY: "wayland-0" })).toBe(false);
    expect(canTrack("darwin", {})).toBe(false);
  });
});
