import { afterEach, describe, expect, it, vi } from "vitest";
import { createApiClient } from "./client";

const BASE = new URL("http://localhost:8080");
const answer = (status: number, data?: unknown) =>
  new Response(JSON.stringify({ data }), { status });

const hangUntilAborted = (_url: URL, init: RequestInit) =>
  new Promise((_resolve, reject) => {
    init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  });

describe("api client", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("renews the token once after a 401", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(answer(401))
      .mockResolvedValueOnce(answer(200, "ok"));
    vi.stubGlobal("fetch", fetchMock);
    const accessToken = vi.fn().mockResolvedValueOnce("old").mockResolvedValueOnce("new");

    const observeDate = vi.fn();

    expect(await createApiClient(BASE, accessToken, observeDate).get("/x")).toBe("ok");
    expect(observeDate).toHaveBeenCalledTimes(2);
    expect(accessToken).toHaveBeenLastCalledWith({ renewed: true });
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe("Bearer new");
  });

  it("gives up on a request that gets no answer", async () => {
    vi.stubGlobal("fetch", hangUntilAborted);

    await expect(createApiClient(BASE, async () => "t", vi.fn(), 20).get("/x")).rejects.toThrow();
  });

  it("fails on any other error answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer(503)));

    await expect(createApiClient(BASE, async () => "t", vi.fn()).get("/x")).rejects.toThrow("503");
  });
});

describe("api errors", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("carries the server error code of a refused post", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ code: "TIME_SEGMENT_SLOT_TAKEN" }), { status: 409 })
      );
    vi.stubGlobal("fetch", fetchMock);
    const api = createApiClient(BASE, async () => "t", vi.fn());

    await expect(api.post("/x", { a: 1 })).rejects.toMatchObject({
      status: 409,
      code: "TIME_SEGMENT_SLOT_TAKEN",
    });
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST", body: '{"a":1}' });
  });
});
