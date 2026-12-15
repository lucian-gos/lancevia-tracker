import { REQUEST_TIMEOUT_MS } from "../../shared/limits";
import { secureUrl } from "../config";
import { ApiError, type ApiClient } from "./client";

type Upload = {
  fileId: string;
  upload: { method: string; url: string; headers: Record<string, string> };
};

const MANAGED_HEADERS = new Set(["content-length", "host"]);

export async function uploadScreenshot(
  api: ApiClient,
  screenshot: Buffer,
  timeoutMs = REQUEST_TIMEOUT_MS
) {
  const contentType = "image/jpeg";
  const { fileId, upload } = await api.post<Upload>("/api/v1/files/uploads", {
    fileName: `screenshot-${Date.now()}.jpg`,
    contentType,
    size: screenshot.length,
    purpose: "WORK_SCREENSHOT",
  });

  const stored = await fetch(secureUrl(upload.url), {
    method: upload.method,
    signal: AbortSignal.timeout(timeoutMs),
    headers: Object.entries(upload.headers).filter(
      ([name]) => !MANAGED_HEADERS.has(name.toLowerCase())
    ),
    body: new Uint8Array(screenshot),
  });
  if (!stored.ok) throw new Error(`Upload failed with status ${stored.status}`);

  const { status } = await api.post<{ status: string }>(`/api/v1/files/${fileId}/complete`);
  if (status !== "CLEAN") throw new ApiError(422, "FILE_REJECTED");
  return fileId;
}
