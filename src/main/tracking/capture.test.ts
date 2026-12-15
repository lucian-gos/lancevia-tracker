import { describe, expect, it, vi } from "vitest";
import { createCapture } from "./capture";

const screen = {
  toJPEG: () => Buffer.from("jpeg"),
  getSize: () => ({ width: 100 }),
  resize: () => screen,
};

describe("capture", () => {
  it("takes the screenshot with the window title and the current memo", async () => {
    const onCapture = vi.fn();
    const memos: Record<string, string> = { a: " Fixing the header " };
    const capture = createCapture({
      now: () => 500,
      grabScreen: async () => screen,
      windowTitle: async () => "Editor",
      memoOf: (contractId) => memos[contractId] ?? "",
      onCapture,
    });

    expect(await capture("a")).toEqual({
      screenshot: Buffer.from("jpeg"),
      capturedAt: 500,
      windowTitle: "Editor",
      memo: "Fixing the header",
    });
    expect(onCapture).toHaveBeenCalledWith("a", screen, 500);
    expect((await capture("b")).memo).toBeNull();
  });
});
