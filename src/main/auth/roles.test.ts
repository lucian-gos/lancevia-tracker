import { describe, expect, it } from "vitest";
import { isFreelancer } from "./roles";

function tokenWith(payload: unknown) {
  return `header.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.signature`;
}

describe("isFreelancer", () => {
  it("is true when the token carries the FREELANCER role", () => {
    expect(
      isFreelancer(tokenWith({ realm_access: { roles: ["FREELANCER", "offline_access"] } }))
    ).toBe(true);
  });

  it("is false for another role", () => {
    expect(isFreelancer(tokenWith({ realm_access: { roles: ["CLIENT"] } }))).toBe(false);
  });

  it("is false when there are no roles", () => {
    expect(isFreelancer(tokenWith({}))).toBe(false);
  });

  it("is false for a token that cannot be read", () => {
    expect(isFreelancer("not-a-token")).toBe(false);
  });
});
