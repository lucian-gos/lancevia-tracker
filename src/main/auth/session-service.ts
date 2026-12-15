import type { Session } from "../../shared/bridge";
import type { Oidc, Tokens } from "./oidc";
import type { TokenStore } from "./token-store";

const SIGNED_OUT: Session = { signedIn: false };

export class SignedOutError extends Error {
  constructor() {
    super("Not signed in");
  }
}

type Dependencies = {
  oidc: Oidc;
  store: TokenStore;
  openUrl: (url: string) => Promise<void>;
  isExpiredGrant: (error: unknown) => boolean;
  signInTimeoutMs: number;
  expiryMarginMs: number;
};

export function createSessionService({
  oidc,
  store,
  openUrl,
  isExpiredGrant,
  signInTimeoutMs,
  expiryMarginMs,
}: Dependencies) {
  let tokens: Tokens | null = null;
  let pendingSignIn: AbortController | null = null;
  let pendingRefresh: Promise<Tokens> | null = null;

  function session(): Session {
    return tokens
      ? { signedIn: true, name: tokens.name, freelancer: tokens.freelancer }
      : SIGNED_OUT;
  }

  async function open(next: Tokens) {
    tokens = next;
    await store.save(next.refreshToken);
    return next;
  }

  async function forget() {
    tokens = null;
    await store.clear();
  }

  async function renew(current: Tokens) {
    try {
      const next = await oidc.refresh(current.refreshToken);
      if (tokens !== current) throw new SignedOutError();
      return await open(next);
    } catch (error) {
      if (tokens === current && isExpiredGrant(error)) {
        await forget();
        throw new SignedOutError();
      }
      throw error;
    }
  }

  function signedInTokens() {
    if (!tokens) throw new SignedOutError();
    return tokens;
  }

  return {
    async restore() {
      const saved = await store.load();
      if (!saved) return session();
      try {
        await open(await oidc.refresh(saved));
      } catch (error) {
        if (isExpiredGrant(error)) await store.clear();
      }
      return session();
    },
    async signIn() {
      pendingSignIn?.abort();
      const attempt = new AbortController();
      pendingSignIn = attempt;
      const signal = AbortSignal.any([attempt.signal, AbortSignal.timeout(signInTimeoutMs)]);
      try {
        await open(await oidc.signIn(openUrl, signal));
      } catch (error) {
        if (!signal.aborted) throw error;
      }
      return session();
    },
    async signOut() {
      const token = tokens?.refreshToken;
      await forget();
      if (token) await oidc.revoke(token).catch(() => undefined);
      return session();
    },
    current: session,
    userId: () => signedInTokens().userId,
    async accessToken({ renewed = false } = {}) {
      const current = signedInTokens();
      if (!renewed && Date.now() < current.expiresAt - expiryMarginMs) return current.accessToken;
      pendingRefresh ??= renew(current).finally(() => (pendingRefresh = null));
      return (await pendingRefresh).accessToken;
    },
  };
}
