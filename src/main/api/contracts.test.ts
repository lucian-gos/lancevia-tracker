import { describe, expect, it, vi } from "vitest";
import type { ApiClient } from "./client";
import { getSlotLength, listContracts, workDiaryUrl } from "./contracts";

const timesheet = {
  weeklyLimitHours: 20,
  summary: { thisWeek: 130 },
  week: {
    days: [
      { date: "2026-12-14", minutes: 100 },
      { date: "2026-12-15", minutes: 30 },
    ],
  },
};

describe("contract helpers", () => {
  it("reads the slot length from the timesheet", async () => {
    const get = vi.fn().mockResolvedValue({ slotMinutes: 10 });

    expect(await getSlotLength({ get } as unknown as ApiClient, "a")).toBe(600_000);
    expect(get).toHaveBeenCalledWith("/api/v1/contracts/a/timesheet");
  });

  it("links to the web work diary", () => {
    expect(workDiaryUrl(new URL("http://localhost:3000"), "a")).toBe(
      "http://localhost:3000/freelancer/contracts/a?tab=timesheet"
    );
  });
});

describe("listContracts", () => {
  it("lists the user's own hourly contracts with their UTC today and week", async () => {
    const get = vi.fn(async (path: string) =>
      path.includes("/my?")
        ? {
            data: [
              { id: "mine", title: "Website", freelancerId: "me" },
              { id: "theirs", title: "Hired by me", freelancerId: "someone" },
            ],
          }
        : timesheet
    );

    const contracts = await listContracts({ get } as unknown as ApiClient, {
      search: " web ",
      userId: "me",
      pageSize: 50,
      now: Date.parse("2026-12-15T23:30:00Z"),
    });

    expect(contracts).toEqual([
      { id: "mine", title: "Website", todayMinutes: 30, weekMinutes: 130, weeklyLimitHours: 20 },
    ]);
    expect(get.mock.calls[0][0]).toBe(
      "/api/v1/contracts/my?contractType=HOURLY&status=ACTIVE&size=50&q=web"
    );
    expect(get).toHaveBeenCalledTimes(2);
  });
});
