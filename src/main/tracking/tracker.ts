import type { Tracking } from "../../shared/bridge";
import type { Activity } from "./activity";

export type Slot = { start: number; end: number };

type Dependencies<Evidence> = {
  now: () => number;
  random: () => number;
  capture: (contractId: string) => Promise<Evidence | null>;
  send: (contractId: string, slot: Slot, evidence: Evidence, activity: Activity) => void;
  activity: {
    start: () => void;
    stop: () => void;
    begin: (slot: Slot) => void;
    read: () => Activity;
  };
};

type Run<Evidence> = {
  contractId: string;
  slotLength: number;
  startedAt: number;
  slot: Slot;
  evidence: Promise<Evidence | null> | null;
  timers: NodeJS.Timeout[];
};

export function slotAt(time: number, length: number): Slot {
  const start = time - (time % length);
  return { start, end: start + length };
}

export function createTracker<Evidence>({
  now,
  random,
  capture,
  send,
  activity,
}: Dependencies<Evidence>) {
  let run: Run<Evidence> | null = null;
  let usedSlot = -Infinity;

  function plan(current: Run<Evidence>, earliest: number) {
    const time = now();
    const start = Math.max(slotAt(time, current.slotLength).start, earliest);
    const slot = { start, end: start + current.slotLength };
    const from = Math.max(time, slot.start);
    const moment = from + random() * (slot.end - from);

    current.slot = slot;
    current.evidence = null;
    activity.begin(slot);
    current.timers = [
      setTimeout(() => take(current), moment - time),
      setTimeout(() => {
        finish(current);
        plan(current, slot.end);
      }, slot.end - time),
    ];
  }

  function take(current: Run<Evidence>) {
    const { contractId, slot } = current;
    if (now() >= slot.end) return;
    current.evidence = capture(contractId).then(
      (evidence) => {
        if (evidence !== null) usedSlot = slot.start;
        return evidence;
      },
      () => null
    );
  }

  function finish({ contractId, slot, evidence }: Run<Evidence>) {
    const totals = activity.read();
    void evidence?.then((captured) => {
      if (captured !== null) send(contractId, slot, captured, totals);
    });
  }

  function stop() {
    if (run) {
      run.timers.forEach(clearTimeout);
      finish(run);
      activity.stop();
      run = null;
    }
    return null;
  }

  function status(): Tracking | null {
    return run ? { contractId: run.contractId, startedAt: run.startedAt } : null;
  }

  return {
    status,
    stop,
    start(contractId: string, slotLength: number) {
      if (run?.contractId === contractId) return status();
      stop();
      run = {
        contractId,
        slotLength,
        startedAt: Date.now(),
        slot: slotAt(now(), slotLength),
        evidence: null,
        timers: [],
      };
      activity.start();
      plan(run, usedSlot + slotLength);
      return status();
    },
  };
}
