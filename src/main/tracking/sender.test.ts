import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/client";
import { SignedOutError } from "../auth/session-service";
import { createSender } from "./sender";

const SLOT = { start: 0, end: 600_000 };
const ACTIVITY = { activeParts: 4, keyCount: 3, clickCount: 2, scrollCount: 1 };
const EVIDENCE = {
  screenshot: Buffer.from("jpeg"),
  capturedAt: 1000,
  windowTitle: "Editor",
  memo: null,
};

function setup() {
  const upload = vi.fn().mockResolvedValue("file-1");
  const record = vi.fn().mockResolvedValue(undefined);
  const report = vi.fn();
  const sender = createSender({ now: () => Date.now(), upload, record, report });
  const send = () => sender.send("a", SLOT, sender.prepare(EVIDENCE), ACTIVITY);
  return { sender, send, upload, record, report };
}

describe("sender", () => {
  beforeEach(() => vi.useFakeTimers({ now: SLOT.end }));
  afterEach(() => vi.useRealTimers());

  it("records the segment with the screenshot uploaded at capture", async () => {
    const { send, upload, record, report } = setup();

    await send();

    expect(upload).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith("a", {
      ...ACTIVITY,
      slotStart: "1970-01-01T00:00:00.000Z",
      screenshotFileId: "file-1",
      capturedAt: "1970-01-01T00:00:01.000Z",
      windowTitle: "Editor",
      memo: null,
    });
    expect(report).toHaveBeenCalledWith("a", null);
  });

  it("retries a failed upload and send while the server is unavailable", async () => {
    const { send, upload, record, report } = setup();
    upload.mockRejectedValueOnce(new Error("offline"));
    record.mockRejectedValueOnce(new ApiError(503, null));

    const sending = send();
    await vi.advanceTimersByTimeAsync(30_000);
    await sending;

    expect(upload).toHaveBeenCalledTimes(2);
    expect(record).toHaveBeenCalledTimes(2);
    expect(report).toHaveBeenCalledWith("a", null);
  });

  it("drops the segment when the following slot ends", async () => {
    const { send, record, report } = setup();
    record.mockRejectedValue(new Error("offline"));

    const sending = send();
    await vi.advanceTimersByTimeAsync(600_000);
    await sending;

    expect(Date.now()).toBeLessThanOrEqual(SLOT.end + 600_000);
    expect(report).toHaveBeenCalledTimes(1);
    expect(report.mock.calls[0][1].message).toContain("could not be reached");
  });

  it.each([
    ["HOURLY_LIMIT_EXCEEDED", true],
    ["CONTRACT_NOT_ACTIVE", true],
    ["TIME_SEGMENT_SLOT_TAKEN", false],
    ["TIME_SEGMENT_SLOT_CLOSED", false],
  ])("does not retry %s", async (code, stopsTracking) => {
    const { send, record, report } = setup();
    record.mockRejectedValue(new ApiError(409, code));

    await send();

    expect(record).toHaveBeenCalledTimes(1);
    expect(report.mock.calls[0][1].stopsTracking).toBe(stopsTracking);
  });

  it("stops tracking without retrying when the session ended", async () => {
    const { send, upload, report } = setup();
    upload.mockRejectedValue(new SignedOutError());

    await send();

    expect(upload).toHaveBeenCalledTimes(2);
    expect(report.mock.calls[0][1]).toMatchObject({ stopsTracking: true });
    expect(report.mock.calls[0][1].message).toContain("sign in again");
  });

  it("gives up silently after a sign-out", async () => {
    const { sender, send, record, report } = setup();
    record.mockRejectedValue(new Error("offline"));

    const sending = send();
    await vi.advanceTimersByTimeAsync(1000);
    sender.reset();
    await vi.advanceTimersByTimeAsync(15_000);
    await sending;

    expect(report).not.toHaveBeenCalled();
  });
});
