import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTracker, slotAt } from "./tracker";

const SLOT = 10 * 60_000;
const MINUTE = 60_000;
const at = (time: string) => Date.parse(`2026-12-15T${time}Z`);
const TOTALS = { activeParts: 4, keyCount: 3, clickCount: 2, scrollCount: 1 };
const slot = (start: string) => slotAt(at(start), SLOT);

function setup() {
  const capture = vi.fn(async (contractId: string) => `shot of ${contractId}`);
  const send = vi.fn();
  const activity = { start: vi.fn(), stop: vi.fn(), begin: vi.fn(), read: () => TOTALS };
  const tracker = createTracker({
    now: () => Date.now(),
    random: () => 0.5,
    capture,
    send,
    activity,
  });
  return { tracker, capture, send, activity };
}

const pass = (minutes: number) => vi.advanceTimersByTimeAsync(minutes * MINUTE);

describe("tracker", () => {
  beforeEach(() => vi.useFakeTimers({ now: at("10:04:00") }));
  afterEach(() => vi.useRealTimers());

  it("aligns slots to the clock", () => {
    expect(slot("10:04:00")).toEqual({ start: at("10:00:00"), end: at("10:10:00") });
  });

  it("captures inside the tracked part and sends when the slot ends", async () => {
    const { tracker, capture, send } = setup();
    tracker.start("a", SLOT);

    await pass(2.9);
    expect(capture).not.toHaveBeenCalled();
    await pass(0.1);
    expect(capture).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
    await pass(3);

    expect(send).toHaveBeenCalledWith("a", slot("10:00:00"), "shot of a", TOTALS);
  });

  it("repeats in every following slot until stopped", async () => {
    const { tracker, capture, send } = setup();
    tracker.start("a", SLOT);

    await pass(26);
    tracker.stop();
    await pass(30);

    expect(capture).toHaveBeenCalledTimes(3);
    expect(send.mock.calls.map(([, sent]) => sent.start)).toEqual([
      at("10:00:00"),
      at("10:10:00"),
      at("10:20:00"),
    ]);
  });

  it("counts input only between start and stop", () => {
    const { tracker, activity } = setup();
    expect(activity.start).not.toHaveBeenCalled();

    tracker.start("a", SLOT);
    expect(activity.begin).toHaveBeenCalledWith(slot("10:00:00"));
    tracker.stop();

    expect(activity.stop).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when stopped before the screenshot", async () => {
    const { tracker, capture, send } = setup();
    tracker.start("a", SLOT);

    await pass(1);
    tracker.stop();
    await pass(30);

    expect(capture).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("tracks one contract at a time and gives a sent slot to no other", async () => {
    const { tracker, send } = setup();
    tracker.start("a", SLOT);
    await pass(4);

    tracker.start("b", SLOT);
    await pass(12);

    expect(tracker.status()?.contractId).toBe("b");
    expect(send.mock.calls.map(([contract, sent]) => [contract, sent.start])).toEqual([
      ["a", at("10:00:00")],
      ["b", at("10:10:00")],
    ]);
  });

  it("goes on when a screenshot fails", async () => {
    const { tracker, capture, send } = setup();
    capture.mockRejectedValueOnce(new Error("denied"));
    tracker.start("a", SLOT);

    await pass(16);

    expect(send.mock.calls.map(([, sent]) => sent.start)).toEqual([at("10:10:00")]);
  });
});
