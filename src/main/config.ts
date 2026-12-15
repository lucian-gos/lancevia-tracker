const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

export function secureUrl(value: string): URL {
  const url = new URL(value);
  if (url.protocol !== "https:" && !LOCAL_HOSTS.includes(url.hostname)) {
    throw new Error(`HTTPS is required for ${url.origin}`);
  }
  return url;
}

export const CONFIG = {
  issuer: secureUrl(process.env.LANCEVIA_ISSUER ?? "http://localhost:8082/realms/lancevia"),
  clientId: "lancevia-tracker",
  apiUrl: secureUrl(process.env.LANCEVIA_API_URL ?? "http://localhost:8080"),
  webUrl: secureUrl(process.env.LANCEVIA_WEB_URL ?? "http://localhost:3000"),
  contractPageSize: 50,
  tokenExpiryMarginMs: 30_000,
  signInTimeoutMs: 5 * 60_000,
};
