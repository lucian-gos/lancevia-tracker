import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

const CALLBACK_PATH = "/callback";
const LOOPBACK = "127.0.0.1";
const DONE_PAGE = "You can close this tab and return to LanceVia Tracker.";

type CallbackListener = {
  redirectUri: string;
  answer: Promise<URL>;
};

export async function listenForCallback(
  state: string,
  signal: AbortSignal
): Promise<CallbackListener> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, LOOPBACK, resolve));
  const { port } = server.address() as AddressInfo;
  const redirectUri = `http://${LOOPBACK}:${port}${CALLBACK_PATH}`;

  const answer = new Promise<URL>((resolve, reject) => {
    const close = () => {
      server.close();
      server.closeAllConnections();
    };
    const abort = () => {
      close();
      reject(new Error("Sign-in was cancelled"));
    };
    if (signal.aborted) return abort();
    signal.addEventListener("abort", abort, { once: true });

    server.on("request", (request, response) => {
      const url = new URL(request.url ?? "/", redirectUri);
      if (url.pathname !== CALLBACK_PATH || url.searchParams.get("state") !== state) {
        response.writeHead(404).end();
        return;
      }
      signal.removeEventListener("abort", abort);
      response.writeHead(200, { "Content-Type": "text/plain", Connection: "close" });
      response.end(DONE_PAGE, () => {
        close();
        resolve(url);
      });
    });
  });

  return { redirectUri, answer };
}
