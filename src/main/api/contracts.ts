import type { Contract, ContractTotals } from "../../shared/bridge";
import { MINUTE_MS } from "../../shared/time";
import type { ApiClient } from "./client";

type ContractPage = { data: { id: string; title: string; freelancerId: string }[] };

type Timesheet = {
  slotMinutes: number;
  weeklyLimitHours: number | null;
  summary: { thisWeek: number };
  week: { days: { date: string; minutes: number }[] };
};

type Query = { search: string; userId: string; pageSize: number; now: number };

const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10);

const getTimesheet = (api: ApiClient, contractId: string) =>
  api.get<Timesheet>(`/api/v1/contracts/${encodeURIComponent(contractId)}/timesheet`);

export async function getTotals(
  api: ApiClient,
  contractId: string,
  now: number
): Promise<ContractTotals> {
  const timesheet = await getTimesheet(api, contractId);
  const today = isoDate(now);
  return {
    todayMinutes: timesheet.week.days.find((day) => day.date === today)?.minutes ?? 0,
    weekMinutes: timesheet.summary.thisWeek,
    weeklyLimitHours: timesheet.weeklyLimitHours,
  };
}

export type Segment = {
  slotStart: string;
  screenshotFileId: string;
  capturedAt: string;
  activeParts: number;
  keyCount: number;
  clickCount: number;
  scrollCount: number;
  windowTitle: string | null;
  memo: string | null;
};

export async function recordSegment(api: ApiClient, contractId: string, segment: Segment) {
  await api.post(`/api/v1/contracts/${encodeURIComponent(contractId)}/time-segments`, segment);
}

export async function getSlotLength(api: ApiClient, contractId: string) {
  return (await getTimesheet(api, contractId)).slotMinutes * MINUTE_MS;
}

export function workDiaryUrl(webUrl: URL, contractId: string) {
  const path = `/freelancer/contracts/${encodeURIComponent(contractId)}?tab=timesheet`;
  return new URL(path, webUrl).href;
}

export async function listContracts(
  api: ApiClient,
  { search, userId, pageSize, now }: Query
): Promise<Contract[]> {
  const params = new URLSearchParams({
    contractType: "HOURLY",
    status: "ACTIVE",
    size: String(pageSize),
  });
  if (search.trim()) params.set("q", search.trim());
  const page = await api.get<ContractPage>(`/api/v1/contracts/my?${params}`);
  return Promise.all(
    page.data
      .filter((contract) => contract.freelancerId === userId)
      .map(async ({ id, title }) => ({ id, title, ...(await getTotals(api, id, now)) }))
  );
}
