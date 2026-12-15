import * as client from "openid-client";
import { listenForCallback } from "./callback";
import { isFreelancer } from "./roles";

export type Tokens = {
  accessToken: string;
  expiresAt: number;
  refreshToken: string;
  userId: string;
  name: string;
  freelancer: boolean;
};

export type Oidc = {
  signIn: (openUrl: (url: string) => Promise<void>, signal: AbortSignal) => Promise<Tokens>;
  refresh: (refreshToken: string) => Promise<Tokens>;
  revoke: (refreshToken: string) => Promise<void>;
};

export function isExpiredGrant(error: unknown) {
  return error instanceof client.ResponseBodyError && error.error === "invalid_grant";
}

function toTokens(response: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers) {
  const claims = response.claims();
  if (!response.refresh_token || !claims) throw new Error("Incomplete token response");
  return {
    accessToken: response.access_token,
    expiresAt: Date.now() + (response.expiresIn() ?? 0) * 1000,
    refreshToken: response.refresh_token,
    userId: claims.sub,
    name: String(claims.name ?? claims.preferred_username ?? claims.sub),
    freelancer: isFreelancer(response.access_token),
  };
}

export function createOidc(issuer: URL, clientId: string): Oidc {
  let discovered: Promise<client.Configuration> | null = null;

  function configuration() {
    discovered ??= client
      .discovery(issuer, clientId, undefined, client.None(), {
        execute: issuer.protocol === "http:" ? [client.allowInsecureRequests] : [],
      })
      .catch((error: unknown) => {
        discovered = null;
        throw error;
      });
    return discovered;
  }

  return {
    async signIn(openUrl, signal) {
      const config = await configuration();
      const verifier = client.randomPKCECodeVerifier();
      const state = client.randomState();
      const listener = await listenForCallback(state, signal);
      const authorizationUrl = client.buildAuthorizationUrl(config, {
        redirect_uri: listener.redirectUri,
        scope: "openid",
        state,
        code_challenge: await client.calculatePKCECodeChallenge(verifier),
        code_challenge_method: "S256",
        prompt: "login",
      });
      const [answer] = await Promise.all([listener.answer, openUrl(authorizationUrl.href)]);
      return toTokens(
        await client.authorizationCodeGrant(config, answer, {
          pkceCodeVerifier: verifier,
          expectedState: state,
        })
      );
    },
    async refresh(refreshToken) {
      return toTokens(await client.refreshTokenGrant(await configuration(), refreshToken));
    },
    async revoke(refreshToken) {
      await client.tokenRevocation(await configuration(), refreshToken, {
        token_type_hint: "refresh_token",
      });
    },
  };
}
