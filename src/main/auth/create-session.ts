import { app, safeStorage, shell } from "electron";
import { join } from "node:path";
import { CONFIG } from "../config";
import { createOidc, isExpiredGrant } from "./oidc";
import { createSessionService } from "./session-service";
import { createTokenStore } from "./token-store";

async function hasKeyStore() {
  return (
    (await safeStorage.isAsyncEncryptionAvailable()) &&
    (process.platform !== "linux" || safeStorage.getSelectedStorageBackend() !== "basic_text")
  );
}

export function createSession() {
  return createSessionService({
    oidc: createOidc(CONFIG.issuer, CONFIG.clientId),
    store: createTokenStore(join(app.getPath("userData"), "refresh-token"), {
      isAvailable: hasKeyStore,
      encrypt: (value) => safeStorage.encryptStringAsync(value),
      decrypt: async (value) => (await safeStorage.decryptStringAsync(value)).result,
    }),
    openUrl: (url) => shell.openExternal(url),
    isExpiredGrant,
    signInTimeoutMs: CONFIG.signInTimeoutMs,
    expiryMarginMs: CONFIG.tokenExpiryMarginMs,
  });
}
