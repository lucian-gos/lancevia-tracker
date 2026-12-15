import { describe, expect, it } from "vitest";
import { listenForCallback } from "./callback";

describe("listenForCallback", () => {
  it("takes one answer with the matching state, then closes", async () => {
    const listener = await listenForCallback("expected", new AbortController().signal);

    const forged = await fetch(`${listener.redirectUri}?code=x&state=other`);
    const genuine = await fetch(`${listener.redirectUri}?code=abc&state=expected`);

    expect(forged.status).toBe(404);
    expect(genuine.status).toBe(200);
    expect((await listener.answer).searchParams.get("code")).toBe("abc");
    await expect(fetch(`${listener.redirectUri}?state=expected`)).rejects.toThrow();
  });

  it("closes when the sign-in is cancelled", async () => {
    const controller = new AbortController();
    const listener = await listenForCallback("expected", controller.signal);

    controller.abort();

    await expect(listener.answer).rejects.toThrow("cancelled");
    await expect(fetch(listener.redirectUri)).rejects.toThrow();
  });
});
