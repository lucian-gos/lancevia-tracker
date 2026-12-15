import { ACTIVITY_PARTS } from "../../shared/limits";
import type { Slot } from "./tracker";

export type InputKind = "key" | "click" | "scroll" | "move";

export type Activity = {
  activeParts: number;
  keyCount: number;
  clickCount: number;
  scrollCount: number;
};

type InputListener = {
  start: (record: (kind: InputKind) => void) => void;
  stop: () => void;
};

export function createActivityMeter(now: () => number, input: InputListener) {
  let slot: Slot | null = null;
  let counts = { key: 0, click: 0, scroll: 0, move: 0 };
  let parts = new Set<number>();

  function record(kind: InputKind) {
    const time = now();
    if (!slot || time < slot.start || time >= slot.end) return;
    counts[kind] += 1;
    parts.add(Math.floor(((time - slot.start) * ACTIVITY_PARTS) / (slot.end - slot.start)));
  }

  return {
    start: () => input.start(record),
    stop() {
      slot = null;
      input.stop();
    },
    begin(next: Slot) {
      slot = next;
      counts = { key: 0, click: 0, scroll: 0, move: 0 };
      parts = new Set();
    },
    read(): Activity {
      return {
        activeParts: parts.size,
        keyCount: counts.key,
        clickCount: counts.click,
        scrollCount: counts.scroll,
      };
    },
  };
}
