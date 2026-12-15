export type Session = { signedIn: false } | { signedIn: true; name: string; freelancer: boolean };

export type ContractTotals = {
  todayMinutes: number;
  weekMinutes: number;
  weeklyLimitHours: number | null;
};

export type Contract = ContractTotals & { id: string; title: string };

export type Tracking = { contractId: string; startedAt: number };

export type CapturePreview = { contractId: string; capturedAt: number; dataUrl: string };

export type SendReport = {
  contractId: string;
  problem: string | null;
  totals: ContractTotals | null;
  tracking: Tracking | null;
};

export type TrackerBridge = {
  getSession: () => Promise<Session>;
  signIn: () => Promise<Session>;
  signOut: () => Promise<Session>;
  listContracts: (query: string) => Promise<Contract[]>;
  openWorkDiary: (contractId: string) => Promise<void>;
  getTracking: () => Promise<Tracking | null>;
  startTracking: (contractId: string) => Promise<Tracking | null>;
  stopTracking: () => Promise<Tracking | null>;
  canTrack: () => Promise<boolean>;
  setMemo: (contractId: string, memo: string) => Promise<void>;
  getLatestCapture: () => Promise<CapturePreview | null>;
  onCapture: (listener: (capture: CapturePreview) => void) => () => void;
  onReport: (listener: (report: SendReport) => void) => () => void;
};

export const CHANNELS = {
  getSession: "session:get",
  signIn: "session:sign-in",
  signOut: "session:sign-out",
  listContracts: "contracts:list",
  openWorkDiary: "contracts:open-work-diary",
  getTracking: "tracking:get",
  startTracking: "tracking:start",
  stopTracking: "tracking:stop",
  canTrack: "tracking:can-track",
  setMemo: "tracking:set-memo",
  getLatestCapture: "capture:latest",
  onCapture: "capture:added",
  onReport: "tracking:report",
} as const satisfies Record<keyof TrackerBridge, string>;
