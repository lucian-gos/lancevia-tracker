import { describe, expect, it } from "vitest";
import { secureUrl } from "./config";

describe("secureUrl", () => {
  it("accepts HTTPS anywhere and HTTP on the local computer", () => {
    expect(secureUrl("https://auth.example.com").hostname).toBe("auth.example.com");
    expect(secureUrl("http://localhost:8082").port).toBe("8082");
    expect(secureUrl("http://127.0.0.1:8080").port).toBe("8080");
  });

  it("refuses HTTP to another computer", () => {
    expect(() => secureUrl("http://auth.example.com")).toThrow("HTTPS is required");
    expect(() => secureUrl("http://localhost.example.com")).toThrow("HTTPS is required");
  });
});
