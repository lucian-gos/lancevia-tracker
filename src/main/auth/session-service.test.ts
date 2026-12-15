import { describe, expect, it, vi } from "vitest";
import type { Oidc } from "./oidc";
import { createSessionService, SignedOutError } from "./session-service";

const EXPIRED = new Error("expired");
const TOKENS = {
  accessToken: "access",
  expiresAt: Date.now() + 600_000,
  refreshToken: "next",
  userId: "user-1",
  name: "Lan",
  freelancer: true,
};

function setup(saved: string | null = null) {
  const oidc = {
    signIn: vi.fn<Oidc["signIn"]>().mockResolvedValue(TOKENS),
    refresh: vi.fn<Oidc["refresh"]>().mockResolvedValue(TOKENS),
    revoke: vi.fn<Oidc["revoke"]>().mockResolvedValue(),
  };
  const store = {
    load: vi.fn().mockResolvedValue(saved),
    save: vi.fn().mockResolvedValue(undefined),
    clear: vi.fn().mockResolvedValue(undefined),
  };
  const service = createSessionService({
    oidc,
    store,
    openUrl: vi.fn(),
    isExpiredGrant: (error) => error === EXPIRED,
    signInTimeoutMs: 1000,
    expiryMarginMs: 30_000,
  });
  return { service, oidc, store };
}

describe("session service", () => {
  it("restores a saved sign-in and saves the new refresh token", async () => {
    const { service, oidc, store } = setup("saved");

    expect(await service.restore()).toEqual({ signedIn: true, name: "Lan", freelancer: true });
    expect(oidc.refresh).toHaveBeenCalledWith("saved");
    expect(store.save).toHaveBeenCalledWith("next");
  });

  it("reports an account without the Freelancer role as not a freelancer", async () => {
    const { service, oidc } = setup();
    oidc.signIn.mockResolvedValue({ ...TOKENS, freelancer: false });

    expect(await service.signIn()).toEqual({ signedIn: true, name: "Lan", freelancer: false });
  });

  it("forgets a saved token that Keycloak no longer accepts", async () => {
    const { service, oidc, store } = setup("saved");
    oidc.refresh.mockRejectedValue(EXPIRED);

    expect(await service.restore()).toEqual({ signedIn: false });
    expect(store.clear).toHaveBeenCalled();
  });

  it("keeps the saved token when Keycloak cannot be reached", async () => {
    const { service, oidc, store } = setup("saved");
    oidc.refresh.mockRejectedValue(new Error("offline"));

    expect(await service.restore()).toEqual({ signedIn: false });
    expect(store.clear).not.toHaveBeenCalled();
  });

  it("revokes and removes the token on sign-out, even when Keycloak is down", async () => {
    const { service, oidc, store } = setup();
    oidc.revoke.mockRejectedValue(new Error("offline"));
    await service.signIn();

    expect(await service.signOut()).toEqual({ signedIn: false });
    expect(oidc.revoke).toHaveBeenCalledWith("next");
    expect(store.clear).toHaveBeenCalled();
  });

  it("renews an expired access token once for calls made together", async () => {
    const { service, oidc } = setup();
    oidc.signIn.mockResolvedValue({ ...TOKENS, expiresAt: Date.now() });
    oidc.refresh.mockResolvedValue({ ...TOKENS, accessToken: "renewed" });
    await service.signIn();

    const answers = await Promise.all([service.accessToken(), service.accessToken()]);

    expect(answers).toEqual(["renewed", "renewed"]);
    expect(oidc.refresh).toHaveBeenCalledTimes(1);
  });

  it("signs out when the grant expired during a renewal", async () => {
    const { service, oidc, store } = setup();
    await service.signIn();
    oidc.refresh.mockRejectedValue(EXPIRED);

    await expect(service.accessToken({ renewed: true })).rejects.toBeInstanceOf(SignedOutError);
    expect(store.clear).toHaveBeenCalled();
    await expect(service.accessToken()).rejects.toThrow("Not signed in");
  });

  it("cancels the earlier attempt when sign-in starts again", async () => {
    const { service, oidc } = setup();
    oidc.signIn.mockImplementationOnce(
      (_openUrl, signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new Error("cancelled")));
        })
    );

    const first = service.signIn();
    const second = service.signIn();

    expect(await second).toEqual({ signedIn: true, name: "Lan", freelancer: true });
    await expect(first).resolves.toBeDefined();
  });
});
