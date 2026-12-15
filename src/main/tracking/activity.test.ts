import { describe, expect, it, vi } from "vitest";
import { createActivityMeter, type InputKind } from "./activity";

function setup() {
  let time = 0;
  let record: (kind: InputKind) => void = () => undefined;
  const input = { start: vi.fn((listener) => (record = listener)), stop: vi.fn() };
  const meter = createActivityMeter(() => time, input);
  const at = (moment: number, kind: InputKind) => {
    time = moment;
    record(kind);
  };
  return { meter, input, at };
}

describe("activity meter", () => {
  it("counts input and the tenths of the slot that had any", () => {
    const { meter, at } = setup();
    meter.start();
    meter.begin({ start: 1000, end: 2000 });

    at(1000, "key");
    at(1050, "click");
    at(1500, "scroll");
    at(1999, "move");

    expect(meter.read()).toEqual({ activeParts: 3, keyCount: 1, clickCount: 1, scrollCount: 1 });
  });

  it("ignores input outside the slot and starts each slot from zero", () => {
    const { meter, input, at } = setup();
    meter.start();
    meter.begin({ start: 1000, end: 2000 });
    at(999, "key");
    at(2000, "key");

    expect(meter.read().keyCount).toBe(0);

    at(1200, "key");
    meter.begin({ start: 2000, end: 3000 });

    expect(meter.read().activeParts).toBe(0);
    meter.stop();
    expect(input.stop).toHaveBeenCalled();
  });
});
