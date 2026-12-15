import { SCREENSHOT_MAX_BYTES } from "../../shared/limits";
import { encodeWithin } from "./jpeg";

export type Evidence = {
  screenshot: Buffer;
  capturedAt: number;
  windowTitle: string | null;
  memo: string | null;
};

type Image = Parameters<typeof encodeWithin>[0];

type Dependencies<Screen extends Image> = {
  now: () => number;
  grabScreen: () => Promise<Screen>;
  windowTitle: () => Promise<string | null>;
  memoOf: (contractId: string) => string;
  onCapture: (contractId: string, screen: Screen, capturedAt: number) => void;
};

export function createCapture<Screen extends Image>({
  now,
  grabScreen,
  windowTitle,
  memoOf,
  onCapture,
}: Dependencies<Screen>) {
  return async (contractId: string): Promise<Evidence> => {
    const capturedAt = now();
    const [screen, title] = await Promise.all([grabScreen(), windowTitle()]);
    const screenshot = encodeWithin(screen, SCREENSHOT_MAX_BYTES);
    onCapture(contractId, screen, capturedAt);
    return { screenshot, capturedAt, windowTitle: title, memo: memoOf(contractId).trim() || null };
  };
}
