import { describe, expect, it } from "vitest";
import { hoursAndMinutes, sessionLength } from "./format";

describe("hoursAndMinutes", () => {
  it("shows minutes as hours and two-digit minutes", () => {
    expect(hoursAndMinutes(0)).toBe("0:00");
    expect(hoursAndMinutes(130)).toBe("2:10");
  });
});

describe("sessionLength", () => {
  it("shows hours and two-digit minutes with units", () => {
    expect(sessionLength(0)).toBe("0hr 00m");
    expect(sessionLength(1230)).toBe("20hr 30m");
  });
});
