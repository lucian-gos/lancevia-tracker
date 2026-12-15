import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTokenStore, type Encryption } from "./token-store";

const reverse = (value: string) => [...value].reverse().join("");

const encryption = (available: boolean): Encryption => ({
  isAvailable: async () => available,
  encrypt: async (value) => Buffer.from(reverse(value)),
  decrypt: async (value) => reverse(value.toString()),
});

describe("token store", () => {
  let directory: string;
  let file: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "tracker-"));
    file = join(directory, "token");
  });

  afterEach(() => rm(directory, { recursive: true, force: true }));

  it("keeps the token encrypted until it is cleared", async () => {
    const store = createTokenStore(file, encryption(true));

    await store.save("secret");

    expect(await readFile(file, "utf8")).not.toContain("secret");
    expect(await store.load()).toBe("secret");
    await store.clear();
    expect(await store.load()).toBeNull();
  });

  it("writes nothing without a key store", async () => {
    const store = createTokenStore(file, encryption(false));

    await store.save("secret");

    await expect(readFile(file)).rejects.toThrow();
    expect(await store.load()).toBeNull();
  });
});
