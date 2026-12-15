import type { TrackerBridge } from "../../shared/bridge";

declare global {
  interface Window {
    tracker: TrackerBridge;
  }
}
