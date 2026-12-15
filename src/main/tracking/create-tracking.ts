import type { NativeImage } from "electron";
import type { CapturePreview, SendReport } from "../../shared/bridge";
import { MEMO_MAX_LENGTH } from "../../shared/limits";
import type { ApiClient } from "../api/client";
import { getSlotLength, getTotals, recordSegment } from "../api/contracts";
import { uploadScreenshot } from "../api/uploads";
import { createActivityMeter } from "./activity";
import { createCapture } from "./capture";
import { inputListener } from "./input";
import { canTrack } from "./platform";
import { captureScreen } from "./screenshot";
import { createSender, type Problem } from "./sender";
import { createTracker } from "./tracker";
import { activeWindowTitle } from "./window-title";

const PREVIEW_WIDTH = 360;

type Dependencies = {
  api: ApiClient;
  now: () => number;
  publishCapture: (capture: CapturePreview) => void;
  publishReport: (report: SendReport) => void;
};

export function createTracking({ api, now, publishCapture, publishReport }: Dependencies) {
  const trackable = canTrack(process.platform, process.env);
  const memos = new Map<string, string>();
  let latest: CapturePreview | null = null;

  async function report(contractId: string, problem: Problem | null) {
    if (problem?.stopsTracking && tracker.status()?.contractId === contractId) tracker.stop();
    const totals = await getTotals(api, contractId, now()).catch(() => null);
    publishReport({
      contractId,
      problem: problem?.message ?? null,
      totals,
      tracking: tracker.status(),
    });
  }

  const sender = createSender({
    now,
    upload: (screenshot) => uploadScreenshot(api, screenshot),
    record: (contractId, segment) => recordSegment(api, contractId, segment),
    report: (contractId, problem) => void report(contractId, problem),
  });

  const capture = createCapture({
    now,
    grabScreen: captureScreen,
    windowTitle: activeWindowTitle,
    memoOf: (contractId) => memos.get(contractId) ?? "",
    onCapture(contractId, screen: NativeImage, capturedAt) {
      const dataUrl = screen.resize({ width: PREVIEW_WIDTH }).toDataURL();
      latest = { contractId, capturedAt, dataUrl };
      publishCapture(latest);
    },
  });

  const tracker = createTracker({
    now,
    random: Math.random,
    capture: async (contractId) => sender.prepare(await capture(contractId)),
    send: (...segment) => void sender.send(...segment),
    activity: createActivityMeter(now, inputListener),
  });

  return {
    canTrack: () => trackable,
    status: tracker.status,
    stop: tracker.stop,
    latestCapture: () => latest,
    async start(contractId: string) {
      if (!trackable) throw new Error("Tracking is not supported on this session");
      return tracker.start(contractId, await getSlotLength(api, contractId));
    },
    setMemo(contractId: string, memo: string) {
      memos.set(contractId, memo.slice(0, MEMO_MAX_LENGTH));
    },
    reset() {
      tracker.stop();
      sender.reset();
      memos.clear();
      latest = null;
    },
  };
}
