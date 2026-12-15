import { readFile, rm, writeFile } from "node:fs/promises";

export type Encryption = {
  isAvailable: () => Promise<boolean>;
  encrypt: (value: string) => Promise<Buffer>;
  decrypt: (value: Buffer) => Promise<string>;
};

export type TokenStore = {
  load: () => Promise<string | null>;
  save: (token: string) => Promise<void>;
  clear: () => Promise<void>;
};

export function createTokenStore(file: string, encryption: Encryption): TokenStore {
  const clear = () => rm(file, { force: true });

  return {
    clear,
    async load() {
      if (!(await encryption.isAvailable())) return null;
      try {
        return await encryption.decrypt(await readFile(file));
      } catch {
        return null;
      }
    },
    async save(token) {
      if (!(await encryption.isAvailable())) return clear();
      await writeFile(file, await encryption.encrypt(token), { mode: 0o600 });
    },
  };
}
