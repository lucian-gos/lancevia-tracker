import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApiClient } from "./client";
import { uploadScreenshot } from "./uploads";

const target = {
  fileId: "file-1",
  upload: {
    method: "PUT",
    url: "http://localhost:9000/quarantine/file-1",
    headers: { "Content-Type": "image/jpeg", "Content-Length": "4" },
  },
};

function setup(status: string) {
  const post = vi.fn(async (path: string) => (path.endsWith("/uploads") ? target : { status }));
  const put = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", put);
  return { api: { post } as unknown as ApiClient, post, put };
}

describe("uploadScreenshot", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uploads to the signed address and confirms the file", async () => {
    const { api, post, put } = setup("CLEAN");

    expect(await uploadScreenshot(api, Buffer.from("jpeg"))).toBe("file-1");
    expect(post.mock.calls[0][0]).toBe("/api/v1/files/uploads");
    expect(put.mock.calls[0][1].headers).toEqual([["Content-Type", "image/jpeg"]]);
    expect(post.mock.calls[1][0]).toBe("/api/v1/files/file-1/complete");
  });

  it("gives up when the storage does not answer", async () => {
    const { api } = setup("CLEAN");
    vi.stubGlobal(
      "fetch",
      (_url: URL, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        })
    );

    await expect(uploadScreenshot(api, Buffer.from("jpeg"), 20)).rejects.toThrow();
  });

  it("fails when the file is rejected", async () => {
    const { api } = setup("REJECTED");

    await expect(uploadScreenshot(api, Buffer.from("jpeg"))).rejects.toMatchObject({
      code: "FILE_REJECTED",
    });
  });
});
