import { ApiError } from "../api/client";
import { SignedOutError } from "../auth/session-service";
import type { Segment } from "../api/contracts";
import type { Activity } from "./activity";
import type { Evidence } from "./capture";
import type { Slot } from "./tracker";

type PendingEvidence = Evidence & { uploaded: Promise<string | null> };

export type Problem = { message: string; stopsTracking: boolean };

type Dependencies = {
  now: () => number;
  upload: (screenshot: Buffer) => Promise<string>;
  record: (contractId: string, segment: Segment) => Promise<void>;
  report: (contractId: string, problem: Problem | null) => void;
};

const RETRY_DELAY_MS = 15_000;

const stopped = (reason: string) => ({
  message: `Tracking stopped: ${reason}.`,
  stopsTracking: true,
});
const lost = (reason: string) => ({
  message: `A segment was not recorded: ${reason}.`,
  stopsTracking: false,
});

const REFUSALS: Record<string, Problem> = {
  HOURLY_LIMIT_EXCEEDED: stopped("the weekly limit has been reached"),
  CONTRACT_NOT_ACTIVE: stopped("this contract is no longer active"),
  CONTRACT_NOT_FOUND: stopped("this contract is not available"),
  TIME_SEGMENT_SLOT_TAKEN: lost("this time is already recorded"),
  TIME_SEGMENT_SLOT_CLOSED: lost("it reached the server too late"),
};
const SIGNED_OUT = stopped("you were signed out, please sign in again");
const REFUSED = lost("the server refused it");
const UNREACHABLE = lost("the server could not be reached");

function refusal(error: unknown) {
  if (error instanceof SignedOutError) return SIGNED_OUT;
  if (!(error instanceof ApiError) || error.status >= 500) return null;
  if (error.status === 408 || error.status === 429) return null;
  return REFUSALS[error.code ?? ""] ?? REFUSED;
}

export function createSender({ now, upload, record, report }: Dependencies) {
  let generation = 0;

  async function send(
    contractId: string,
    slot: Slot,
    evidence: PendingEvidence,
    activity: Activity
  ) {
    const started = generation;
    const deadline = slot.end + (slot.end - slot.start);
    const capturedAt = Math.min(Math.max(evidence.capturedAt, slot.start), slot.end - 1);
    let fileId = await evidence.uploaded;

    while (started === generation) {
      try {
        fileId ??= await upload(evidence.screenshot);
        await record(contractId, {
          ...activity,
          slotStart: new Date(slot.start).toISOString(),
          screenshotFileId: fileId,
          capturedAt: new Date(capturedAt).toISOString(),
          windowTitle: evidence.windowTitle,
          memo: evidence.memo,
        });
        return report(contractId, null);
      } catch (error) {
        const problem = refusal(error);
        if (problem) return report(contractId, problem);
        if (now() + RETRY_DELAY_MS >= deadline) return report(contractId, UNREACHABLE);
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }

  return {
    send,
    prepare(evidence: Evidence): PendingEvidence {
      return { ...evidence, uploaded: upload(evidence.screenshot).catch(() => null) };
    },
    reset() {
      generation += 1;
    },
  };
}
