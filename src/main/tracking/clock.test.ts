import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createClock } from "./clock";

describe("server clock", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-15T10:00:00Z") }));
  afterEach(() => vi.useRealTimers());

  it("follows the server when the computer clock is wrong", () => {
    const clock = createClock();

    clock.observe("Tue, 15 Dec 2026 10:07:00 GMT");

    expect(new Date(clock.now()).toISOString()).toBe("2026-12-15T10:07:00.500Z");
  });

  it("keeps its time when an answer has no date", () => {
    const clock = createClock();

    clock.observe(null);

    expect(clock.now()).toBe(Date.now());
  });
});
